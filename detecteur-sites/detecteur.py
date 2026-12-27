#!/usr/bin/env python3
"""Détecte les entreprises sans site web, ou dont le site ne fonctionne pas.

Sources : OpenStreetMap (--ville) ou un fichier CSV (--csv).
Aucune dépendance : Python 3.9 ou plus récent suffit. Voir README.md.
"""
import argparse
import csv
import functools
import gzip
import html
import http.client
import io
import ipaddress
import json
import os
import re
import socket
import ssl
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass

AGENT = "Mozilla/5.0 (compatible; detecteur-sites/1.0)"
NOMINATIM = "https://nominatim.openstreetmap.org/search"
# Serveur principal, puis miroir public s'il est injoignable ou saturé.
OVERPASS = ("https://overpass-api.de/api/interpreter",
            "https://maps.mail.ru/osm/tools/overpass/api/interpreter")
TEMOINS = ("https://www.openstreetmap.org", "https://www.wikipedia.org", "https://pypi.org")
DNS_PUBLIC = "https://dns.google/resolve"
TAILLE_MAX = 600_000

# Statuts, du plus au moins intéressant pour la prospection.
STATUTS = {
    "sans_site": "Aucun site trouvé",
    "site_hs": "Site hors service",
    "reseaux_seulement": "Réseaux sociaux / annuaire seulement",
    "site_degrade": "Site à améliorer",
    "a_verifier": "À vérifier à la main",
    "ok": "Site fonctionnel",
}

# Sélecteurs OpenStreetMap par catégorie.
CATEGORIES = {
    "commerces": ['["shop"]["shop"!="vacant"]'],
    "artisans": ['["craft"]'],
    "restaurants": ['["amenity"~"^(restaurant|cafe|bar|pub|fast_food|ice_cream)$"]'],
    "bureaux": ['["office"]["office"!~"^(government|diplomatic|political_party)$"]'],
    "hebergements": ['["tourism"~"^(hotel|guest_house|hostel|chalet|apartment|camp_site)$"]'],
    "services": ['["amenity"~"^(car_rental|car_wash|driving_school|veterinary|childcare|studio)$"]',
                 '["leisure"~"^(fitness_centre|dance|escape_game)$"]'],
}

PLATEFORMES = (
    "facebook.com", "fb.com", "fb.me", "instagram.com", "twitter.com", "x.com", "tiktok.com",
    "linkedin.com", "youtube.com", "linktr.ee", "wa.me", "pagesjaunes.fr", "tripadvisor.com",
    "tripadvisor.fr", "yelp.com", "yelp.fr", "google.com", "goo.gl", "planity.com", "doctolib.fr",
    "booking.com", "airbnb.com", "airbnb.fr", "ubereats.com", "deliveroo.fr", "just-eat.fr",
    "thefork.fr", "thefork.com", "lafourchette.com", "treatwell.fr",
)

MESSAGERIES = {
    "gmail.com", "googlemail.com", "hotmail.com", "hotmail.fr", "outlook.com", "outlook.fr",
    "live.fr", "live.com", "msn.com", "yahoo.com", "yahoo.fr", "ymail.com", "icloud.com", "me.com",
    "aol.com", "orange.fr", "wanadoo.fr", "free.fr", "sfr.fr", "neuf.fr", "laposte.net", "bbox.fr",
    "numericable.fr", "club-internet.fr", "gmx.fr", "gmx.com", "protonmail.com", "proton.me",
    "skynet.be", "bluewin.ch", "videotron.ca",
}

HOTES_PARKING = ("sedoparking.com", "sedo.com", "parkingcrew.net", "bodis.com", "hugedomains.com",
                 "dan.com", "afternic.com", "undeveloped.com", "above.com")
TEXTE_PARKING = re.compile(
    r"(this )?domain( name)? (is|may be) (for sale|parked)|buy this domain|domain parking"
    r"|(ce )?(nom de )?domaine (est )?([aà] vendre|en vente|est parqu[ée])"
    r"|acheter ce (nom de )?domaine|parked free, courtesy of", re.I)
PAGE_DEFAUT = re.compile(
    r"welcome to nginx|apache2? .{0,20}default page|^\s*index of /|^\s*it works!\s*$"
    r"|iis windows server|default web site page|plesk .{0,30}default page"
    r"|site (n'est|n’est) pas (encore )?(install|configur)"
    r"|account (has been )?suspended|compte (a été )?suspendu"
    r"|error establishing a database connection|erreur lors de la connexion à la base de données"
    r"|page cannot be displayed\. please contact your service provider"
    r"|there has been a critical error on this website"
    r"|il y a eu une erreur critique sur ce site", re.I)
CONSTRUCTION = re.compile(
    r"en construction|en (cours de )?maintenance|under construction|under maintenance|coming soon"
    r"|bient[ôo]t (disponible|en ligne)|site en travaux", re.I)


@dataclass
class Entreprise:
    nom: str
    site: str = ""
    telephone: str = ""
    email: str = ""
    adresse: str = ""
    code_postal: str = ""
    ville: str = ""
    categorie: str = ""
    reseaux: str = ""
    source: str = ""
    statut: str = ""
    detail: str = ""


class ErreurOutil(Exception):
    """Erreur à montrer telle quelle à l'utilisateur."""


# ---------------------------------------------------------------- Accès HTTP

class AdresseInterdite(Exception):
    pass


def verifier_adresse_publique(url):
    """Refuse les adresses internes : les URL viennent de données que n'importe qui peut éditer."""
    morceaux = urllib.parse.urlsplit(url)
    if morceaux.scheme not in ("http", "https") or not morceaux.hostname:
        raise AdresseInterdite("adresse web invalide")
    proxys = urllib.request.getproxies()
    if (proxys.get(morceaux.scheme) or proxys.get("https")) and not urllib.request.proxy_bypass(morceaux.hostname):
        return  # c'est le proxy qui résout le nom et applique ses règles
    for info in socket.getaddrinfo(morceaux.hostname, None, type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(info[4][0].split("%")[0]).is_global:
            raise AdresseInterdite("l'adresse pointe vers un réseau privé")


class Redirections(urllib.request.HTTPRedirectHandler):
    def __init__(self, controle):
        self.controle = controle

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        self.controle(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class HTTPParTunnel(urllib.request.HTTPHandler):
    """Si seul un proxy HTTPS est configuré, y fait aussi passer les sites en http://."""

    def http_open(self, req):
        proxys = urllib.request.getproxies()
        if not proxys.get("https") or proxys.get("http") or urllib.request.proxy_bypass(req.host):
            return super().http_open(req)
        proxy = urllib.parse.urlsplit(proxys["https"])

        def connexion(hote, **options):
            c = http.client.HTTPConnection(proxy.hostname, proxy.port, **options)
            c.set_tunnel(hote)
            return c
        return self.do_open(connexion, req)


@functools.lru_cache(maxsize=None)
def domaine_existe(hote):
    """Interroge un DNS public : True, False, ou None si on ne peut pas conclure."""
    requete = urllib.request.Request(
        DNS_PUBLIC + "?" + urllib.parse.urlencode({"name": hote, "type": "A"}), headers={"User-Agent": AGENT})
    try:
        with urllib.request.urlopen(requete, timeout=8) as flux:
            reponse = json.load(flux)
    except (OSError, http.client.HTTPException, ValueError):
        return None
    if reponse.get("Status") == 3:  # NXDOMAIN
        return False
    return True if reponse.get("Answer") else None


@dataclass
class Reponse:
    code: int
    url: str
    corps: str


def telecharger(url, delai, controle):
    controle(url)
    ouvreur = urllib.request.build_opener(
        Redirections(controle), HTTPParTunnel(), urllib.request.HTTPCookieProcessor())
    requete = urllib.request.Request(url, headers={
        "User-Agent": AGENT, "Accept": "text/html,*/*;q=0.8", "Accept-Language": "fr,en;q=0.7"})
    try:
        flux = ouvreur.open(requete, timeout=delai)
    except urllib.error.HTTPError as erreur:
        with erreur:
            return Reponse(erreur.code, erreur.geturl() or url, "")
    with flux:
        fin, blocs, taille = time.monotonic() + 2 * delai, [], 0
        while taille < TAILLE_MAX:
            if time.monotonic() > fin:
                raise TimeoutError("réponse trop lente")
            bloc = flux.read1(65536)
            if not bloc:
                break
            blocs.append(bloc)
            taille += len(bloc)
        brut = b"".join(blocs)
        if brut[:2] == b"\x1f\x8b":
            try:
                brut = gzip.GzipFile(fileobj=io.BytesIO(brut)).read1(TAILLE_MAX)
            except (OSError, EOFError):
                pass
        jeu = flux.headers.get_content_charset()
        if not jeu:
            trouve = re.search(rb"charset=[\"']?([\w-]+)", brut[:4096], re.I)
            jeu = trouve.group(1).decode("ascii") if trouve else "utf-8"
        try:
            corps = brut.decode(jeu, "replace")
        except LookupError:
            corps = brut.decode("utf-8", "replace")
        return Reponse(flux.status, flux.geturl(), corps)


# --------------------------------------------------------- Diagnostic du site

def normaliser_url(brut):
    """Renvoie une URL propre, ou "" si la valeur n'est pas exploitable."""
    brut = re.split(r";|\s+", (brut or "").strip())[0]
    if not brut:
        return ""
    if "://" not in brut:
        brut = "https://" + brut.lstrip("/")
    try:
        m = urllib.parse.urlsplit(brut)
        hote = (m.hostname or "").encode("idna").decode("ascii")
        port = f":{m.port}" if m.port else ""
    except (ValueError, UnicodeError):
        return ""
    if m.scheme.lower() not in ("http", "https") or "." not in hote:
        return ""
    return urllib.parse.urlunsplit((
        m.scheme.lower(), hote + port, urllib.parse.quote(m.path or "/", safe="/%:@!$&'()*+,;=~-._"),
        urllib.parse.quote(m.query, safe="/%:@!$&'()*+,;=~-._?"), ""))


def hote_dans(url, domaines):
    hote = (urllib.parse.urlsplit(url).hostname or "").lower()
    return any(hote == d or hote.endswith("." + d) for d in domaines)


def texte_visible(corps):
    corps = re.sub(r"(?is)<(script|style|noscript|template)\b.*?</\1\s*>|<!--.*?-->", " ", corps)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]*>", " ", corps))).strip()


def classer_erreur(erreur):
    """Traduit une exception réseau en (genre, explication)."""
    if isinstance(erreur, urllib.error.URLError) and isinstance(erreur.reason, BaseException):
        erreur = erreur.reason
    if isinstance(erreur, AdresseInterdite):
        return "incertain", str(erreur)
    if isinstance(erreur, socket.gaierror):
        if erreur.errno == socket.EAI_AGAIN:
            return "incertain", "résolution DNS momentanément impossible"
        return "dns", "le nom de domaine n'existe plus ou n'est pas configuré"
    if isinstance(erreur, ssl.SSLCertVerificationError):
        motifs = {10: "certificat HTTPS expiré", 18: "certificat HTTPS auto-signé",
                  19: "certificat HTTPS auto-signé", 62: "certificat HTTPS d'un autre domaine"}
        if erreur.verify_code in motifs:
            return "certificat", motifs[erreur.verify_code] + " (alerte dans le navigateur)"
        # Chaîne incomplète : les navigateurs savent souvent la reconstituer.
        return "incertain", "certificat HTTPS non vérifiable"
    if isinstance(erreur, ssl.SSLError):
        return "https", "HTTPS mal configuré"
    if isinstance(erreur, TimeoutError):
        return "connexion", "le serveur ne répond pas (délai dépassé)"
    if isinstance(erreur, ConnectionRefusedError):
        return "connexion", "connexion refusée par le serveur"
    if "Tunnel connection failed" in str(erreur):
        return "proxy", "site injoignable à travers le proxy de votre réseau"
    if isinstance(erreur, urllib.error.HTTPError):
        return "http", "boucle de redirections"
    if isinstance(erreur, (ConnectionError, http.client.HTTPException)):
        return "connexion", "le serveur coupe la connexion"
    return "incertain", f"erreur réseau : {erreur}"


def analyser_page(rep):
    """Renvoie (statut, détail) pour une page servie avec un code 2xx."""
    texte = texte_visible(rep.corps)
    if hote_dans(rep.url, HOTES_PARKING) or (len(texte) < 3000 and TEXTE_PARKING.search(texte)):
        return "site_hs", "domaine à vendre ou parqué"
    if len(texte) < 2000 and PAGE_DEFAUT.search(texte):
        return "site_hs", "page d'erreur ou page par défaut de l'hébergeur"
    if hote_dans(rep.url, PLATEFORMES):
        return "reseaux_seulement", "le site redirige vers " + urllib.parse.urlsplit(rep.url).hostname
    if len(texte) < 700 and CONSTRUCTION.search(texte):
        return "site_hs", "site en construction ou en maintenance"
    if len(texte) < 20 and not re.search(r"<(script|i?frame|img|svg|object|meta[^>]+refresh)", rep.corps, re.I):
        return "site_hs", "page vide"
    defauts = []
    if rep.url.startswith("http://"):
        defauts.append("pas de HTTPS")
    if not re.search(r"<meta[^>]+name\s*=\s*[\"']?viewport", rep.corps, re.I):
        defauts.append("non adapté aux mobiles")
    annees = [int(a) for a in re.findall(r"(?:©|copyright)\D{0,20}(?:\d{4}\s*[-–]\s*)?(20\d\d)", texte, re.I)]
    if annees and max(annees) <= time.localtime().tm_year - 5:
        defauts.append(f"copyright de {max(annees)}")
    return ("site_degrade", ", ".join(defauts)) if defauts else ("ok", "")


def diagnostiquer(url, delai=12, controle=verifier_adresse_publique, pause=2):
    """Teste une URL normalisée. Renvoie (statut, détail, Reponse ou None)."""
    m = urllib.parse.urlsplit(url)

    def essayer(adresse):
        try:
            rep = telecharger(adresse, delai, controle)
        except (OSError, http.client.HTTPException, AdresseInterdite, ValueError) as erreur:
            genre, detail = classer_erreur(erreur)
            if genre in ("dns", "proxy"):
                # Un proxy ou un DNS d'entreprise peut ignorer des domaines bien vivants.
                existe = domaine_existe(urllib.parse.urlsplit(adresse).hostname)
                if existe is False:
                    return None, ("dns", "le nom de domaine n'existe plus ou n'est pas configuré")
                if existe or genre == "proxy":
                    return None, ("incertain", detail if genre == "proxy" else "domaine existant mais injoignable d'ici")
            return None, (genre, detail)
        return rep, None

    rep, echec = essayer(url)
    if (echec and echec[0] in ("connexion", "incertain")) or (rep and rep.code >= 500):
        time.sleep(pause)  # une panne passagère ne doit pas condamner le site
        rep, echec = essayer(url)

    if echec:
        genre, detail = echec
        # Autres façons d'atteindre le même site : avec/sans www, puis en HTTP simple.
        variantes = []
        if genre in ("dns", "certificat"):
            autre = m.netloc[4:] if m.netloc.startswith("www.") else "www." + m.netloc
            variantes.append(m._replace(netloc=autre).geturl())
        if m.scheme == "https" and genre in ("certificat", "https", "connexion"):
            variantes.append(m._replace(scheme="http").geturl())
        for variante in variantes:
            rep2, _ = essayer(variante)
            if rep2 and rep2.code < 300:
                statut, detail2 = analyser_page(rep2)
                if genre != "dns" and statut in ("ok", "site_degrade"):
                    statut, detail2 = "site_degrade", detail + (f", {detail2}" if detail2 else "")
                return statut, detail2, rep2
        # Délai dépassé et connexion coupée : panne, ou pare-feu qui rejette les robots.
        if genre == "connexion" and "refusée" not in detail:
            return "a_verifier", detail + " : panne ou blocage des robots", None
        return ("a_verifier" if genre == "incertain" else "site_hs"), detail, None

    if rep.code in (401, 402, 403, 405, 406, 418, 421, 423, 429, 451, 503, 999):
        return "a_verifier", f"code {rep.code} : accès refusé au robot ou service indisponible", rep
    if rep.code in (502, 504) and urllib.request.getproxies().get("https"):
        # Ce code peut venir du proxy et non du site.
        if domaine_existe(m.hostname) is False:
            return "site_hs", "le nom de domaine n'existe plus ou n'est pas configuré", None
        return "a_verifier", f"code {rep.code} : site injoignable à travers le proxy", rep
    if rep.code >= 400:
        if rep.code in (404, 410) and m.path not in ("", "/"):
            accueil, _ = essayer(f"{m.scheme}://{m.netloc}/")
            if accueil and accueil.code < 300:
                statut, detail = analyser_page(accueil)
                note = "lien de la fiche périmé, mais l'accueil répond"
                return statut, f"{detail}, {note}" if detail else note, accueil
        return "site_hs", f"erreur HTTP {rep.code}", rep
    return (*analyser_page(rep), rep)


# ------------------------------------------------- Recherche d'un site oublié

def simplifier(texte):
    texte = unicodedata.normalize("NFKD", texte.replace("œ", "oe").replace("Œ", "OE"))
    texte = "".join(c for c in texte if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", " ", texte).strip()


def domaines_possibles(e):
    """Domaines plausibles : celui de l'e-mail, puis ceux dérivés du nom."""
    domaines = []
    if "@" in e.email:
        d = e.email.split(";")[0].rsplit("@", 1)[1].strip().lower()
        if d and d not in MESSAGERIES:
            domaines.append(d)
    mots = simplifier(e.nom).split()
    if len("".join(mots)) >= 5:
        for base in dict.fromkeys(("".join(mots), "-".join(mots))):
            if len(base) <= 63:
                domaines += [base + ".fr", base + ".com"]
    return list(dict.fromkeys(domaines))


def page_correspond(e, corps):
    """La page est-elle celle de l'entreprise ? Il faut le nom ET un indice local."""
    texte = f" {simplifier(texte_visible(corps))} "
    titre = re.search(r"(?is)<title[^>]*>(.*?)</title>", corps)
    if titre:
        texte += simplifier(html.unescape(titre.group(1))) + " "
    if f" {simplifier(e.nom)} " not in texte:
        return False
    chiffres = re.sub(r"\D", "", corps)
    tel = re.sub(r"\D", "", e.telephone.split(";")[0])[-9:]
    return bool((len(tel) == 9 and tel in chiffres)
                or (e.code_postal and f" {simplifier(e.code_postal)} " in texte)
                or (e.ville and f" {simplifier(e.ville)} " in texte))


def chercher_site(e, delai, controle, pause):
    for domaine in domaines_possibles(e):
        url = normaliser_url(domaine)
        if not url or domaine_existe(domaine) is False:
            continue
        statut, detail, rep = diagnostiquer(url, delai, controle, pause)
        if rep and rep.code < 300 and page_correspond(e, rep.corps):
            return rep.url, statut, detail
    return None


def evaluer(e, delai=12, deviner=True, controle=verifier_adresse_publique, pause=2):
    url = normaliser_url(e.site)
    if e.site and not url:
        e.statut, e.detail = "a_verifier", "adresse web illisible dans la fiche"
        return e
    if url and hote_dans(url, PLATEFORMES):
        e.reseaux, e.site, url = e.reseaux or url, "", ""
    if url:
        e.statut, e.detail, _ = diagnostiquer(url, delai, controle, pause)
        return e
    trouve = chercher_site(e, delai, controle, pause) if deviner else None
    if trouve:
        e.site, e.statut, detail = trouve
        e.detail = "site absent de la fiche, retrouvé" + (f" ; {detail}" if detail else "")
    elif e.reseaux:
        e.statut, e.detail = "reseaux_seulement", "pas de site propre connu"
    else:
        e.statut, e.detail = "sans_site", "aucun site dans la fiche"
        if deviner:
            e.detail += " ni aux adresses probables"
    return e


# ------------------------------------------------------------------- Sources

def appeler_api(url, donnees=None, delai=60, essais=3):
    corps = urllib.parse.urlencode(donnees).encode() if donnees else None
    requete = urllib.request.Request(url, corps, {"User-Agent": "detecteur-sites/1.0"})
    hote = urllib.parse.urlsplit(url).hostname
    for essai in range(essais):
        try:
            with urllib.request.urlopen(requete, timeout=delai) as flux:
                return json.load(flux)
        except urllib.error.HTTPError as erreur:
            if erreur.code not in (429, 502, 503, 504) or essai == essais - 1:
                raise ErreurOutil(f"{hote} a répondu {erreur.code}. Réessayez plus tard.")
        except (OSError, http.client.HTTPException, ValueError) as erreur:
            if essai == essais - 1:
                raise ErreurOutil(f"{hote} est injoignable : {erreur}")
        time.sleep(5 * (essai + 1))


def depuis_osm(ville, pays, categories, chaines, nominatim, overpass):
    params = {"q": ville, "format": "jsonv2", "limit": 10}
    if pays:
        params["countrycodes"] = pays
    lieux = appeler_api(nominatim + "?" + urllib.parse.urlencode(params))
    lieu = next((x for x in lieux if x.get("osm_type") == "relation"
                 and x.get("category") in ("boundary", "place")), None)
    if not lieu:
        raise ErreurOutil(f"Commune introuvable : {ville}. Précisez, par ex. « Saint-Denis, Réunion ».")
    print(f"Zone : {lieu['display_name']}", file=sys.stderr)

    filtres = "".join(f'nwr{s}["name"](area.z);' for c in categories for s in CATEGORIES[c])
    requete = (f"[out:json][timeout:180];area({3_600_000_000 + int(lieu['osm_id'])})->.z;"
               f"({filtres});out center tags;")
    for i, serveur in enumerate(overpass):
        try:
            reponse = appeler_api(serveur, {"data": requete}, delai=200, essais=1)
            break
        except ErreurOutil as erreur:
            if i == len(overpass) - 1:
                raise
            print(f"{erreur} Essai d'un autre serveur…", file=sys.stderr)
    if reponse.get("remark"):
        raise ErreurOutil(f"Réponse OpenStreetMap incomplète ({reponse['remark']}). "
                          "Réduisez la zone ou les catégories.")
    return convertir_osm(reponse["elements"], lieu.get("name") or ville, chaines)


def convertir_osm(elements, ville, chaines=False):
    resultat, vus = [], set()
    for el in elements:
        t = el.get("tags", {})
        if not t.get("name") or (not chaines and ("brand" in t or "brand:wikidata" in t)):
            continue

        def tag(*cles):
            return next((t[c] for c in cles if t.get(c)), "")
        reseaux = tag("contact:facebook", "facebook", "contact:instagram", "instagram")
        adresse = " ".join(filter(None, (tag("addr:housenumber", "contact:housenumber"),
                                         tag("addr:street", "contact:street"))))
        # Un même commerce est parfois saisi deux fois (point et bâtiment).
        cle = (simplifier(t["name"]), simplifier(adresse) or el["id"])
        if cle in vus:
            continue
        vus.add(cle)
        resultat.append(Entreprise(
            nom=t["name"], site=tag("website", "contact:website", "url"),
            telephone=tag("phone", "contact:phone", "contact:mobile", "mobile"),
            email=tag("email", "contact:email"), adresse=adresse,
            code_postal=tag("addr:postcode", "contact:postcode"),
            ville=tag("addr:city", "contact:city") or ville,
            categorie=tag("shop", "craft", "amenity", "tourism", "leisure", "office"),
            reseaux=reseaux, source=f"https://www.openstreetmap.org/{el['type']}/{el['id']}"))
    return resultat


COLONNES = {
    "nom": ("nom", "name", "entreprise", "raison sociale", "denomination", "societe", "company"),
    "site": ("site", "site web", "site internet", "website", "url", "web"),
    "telephone": ("telephone", "tel", "phone", "mobile"),
    "email": ("email", "e mail", "mail", "courriel"),
    "adresse": ("adresse", "address", "rue"),
    "code_postal": ("code postal", "cp", "postcode", "zip"),
    "ville": ("ville", "commune", "city"),
    "categorie": ("categorie", "activite", "secteur", "category"),
    "reseaux": ("reseaux", "facebook", "instagram"),
}


def depuis_csv(chemin):
    try:
        with open(chemin, "rb") as f:
            brut = f.read()
    except OSError as erreur:
        raise ErreurOutil(f"Lecture impossible : {erreur}")
    try:
        texte = brut.decode("utf-8-sig")
    except UnicodeDecodeError:
        texte = brut.decode("cp1252", "replace")
    entete = texte.split("\n", 1)[0]
    lecteur = csv.DictReader(io.StringIO(texte, newline=""), delimiter=max(";,\t", key=entete.count))
    titres = {simplifier(c): c for c in lecteur.fieldnames or [] if c}
    champs = {k: next((titres[a] for a in alias if a in titres), None) for k, alias in COLONNES.items()}
    if not champs["nom"]:
        raise ErreurOutil("Le CSV doit avoir une colonne « nom » (ou « entreprise », « raison sociale »…).")
    lignes = ({k: (ligne.get(c) or "").strip() for k, c in champs.items() if c} for ligne in lecteur)
    return [Entreprise(**v) for v in lignes if v["nom"]]


def verifier_connexion(delai):
    """Sans cela, une panne locale ferait passer tous les sites pour hors service."""
    for url in TEMOINS:
        try:
            if telecharger(url, delai, lambda _: None).code < 400:
                return
        except (OSError, http.client.HTTPException):
            pass
    raise ErreurOutil("Pas d'accès à Internet : les résultats seraient faux, arrêt.")


# ------------------------------------------------------------------ Rapports

EXPORT = ("statut", "detail", "nom", "categorie", "telephone", "email", "adresse",
          "code_postal", "ville", "site", "reseaux", "source")


def cellule(valeur):
    """Empêche un tableur d'exécuter une valeur comme formule (sauf numéros en +33)."""
    if re.match(r"[=@\t\r+-]", valeur) and not re.fullmatch(r"\+[\d\s().;+/-]+", valeur):
        return "'" + valeur
    return valeur


def ecrire_csv(entreprises, chemin):
    # BOM et point-virgule : ouverture directe dans Excel en français.
    with open(chemin, "w", encoding="utf-8-sig", newline="") as f:
        sortie = csv.writer(f, delimiter=";")
        sortie.writerow(EXPORT)
        sortie.writerows([cellule(getattr(e, c)) for c in EXPORT] for e in entreprises)


def ecrire_html(entreprises, chemin):
    esc = html.escape

    def lien(url, texte):
        if not re.match(r"https?://", url, re.I):
            return esc(url)
        return f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(texte)}</a>'

    def appel(numero):
        premier = re.sub(r"[^\d+]", "", re.split(r"[;,/]", numero)[0].replace("(0)", ""))
        return f'<a href="tel:{premier}">{esc(numero)}</a>' if premier else esc(numero)

    lignes = []
    for e in entreprises:
        recherche = "https://www.google.com/search?" + urllib.parse.urlencode({"q": f"{e.nom} {e.ville}"})
        adresse = " ".join(filter(None, (e.adresse, e.code_postal, e.ville)))
        liens = [lien(normaliser_url(e.site) or e.site, "site") if e.site else "",
                 lien(e.reseaux, "réseau social") if e.reseaux else "",
                 lien(e.source, "fiche") if e.source else "", lien(recherche, "rechercher")]
        lignes.append(
            f'<tr data-s="{e.statut}"><td><span class="b {e.statut}">{STATUTS[e.statut]}</span>'
            f'<small>{esc(e.detail)}</small></td><td><strong>{esc(e.nom)}</strong>'
            f'<small>{esc(e.categorie)}</small></td><td>{appel(e.telephone)}<small>{esc(e.email)}</small></td>'
            f'<td>{esc(adresse)}</td><td>{" · ".join(filter(None, liens))}</td></tr>')
    options = "".join(
        f'<option value="{s}">{l} ({sum(e.statut == s for e in entreprises)})</option>'
        for s, l in STATUTS.items())
    page = f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Entreprises sans site ou au site défaillant</title><style>
:root{{color-scheme:light dark}}
body{{font:15px/1.45 system-ui,sans-serif;max-width:1200px;margin:2rem auto;padding:0 1rem}}
.f{{display:flex;gap:.75rem;flex-wrap:wrap;margin:1rem 0}}input,select{{font:inherit;padding:.45rem}}
.t{{overflow-x:auto}}table{{border-collapse:collapse;width:100%}}
th,td{{text-align:left;vertical-align:top;padding:.6rem;border-bottom:1px solid #8884}}
small{{display:block;opacity:.75}}.b{{font-weight:600;white-space:nowrap}}
.sans_site,.site_hs{{color:light-dark(#b42318,#ff9a8f)}}
.reseaux_seulement,.site_degrade{{color:light-dark(#8a5300,#f2bd6b)}}
.ok{{color:light-dark(#1b7041,#7dd6a4)}}
@media(max-width:700px){{thead{{display:none}}tr:not([hidden]),td{{display:block}}td{{border:0;padding:.15rem 0}}
tr{{border-bottom:1px solid #8886;padding:.7rem 0}}td:empty{{display:none}}a{{display:inline-block;padding:.3rem 0}}}}
</style></head><body><h1>Entreprises sans site ou au site défaillant</h1>
<p>« Aucun site trouvé » ne prouve pas l'absence de site : utilisez « rechercher » avant de contacter l'entreprise.</p>
<div class="f"><select id="s" aria-label="Statut"><option value="">Tous les statuts ({len(entreprises)})</option>{options}</select>
<input id="q" type="search" aria-label="Rechercher" placeholder="Nom, activité, rue…">
<label><input id="c" type="checkbox"> Avec téléphone ou e-mail</label><span id="n" role="status"></span></div>
<div class="t"><table><thead><tr><th>Statut</th><th>Entreprise</th><th>Contact</th><th>Adresse</th><th>Liens</th></tr></thead>
<tbody>{"".join(lignes)}</tbody></table></div>
<p><small>Données de la carte : © contributeurs OpenStreetMap, licence ODbL.</small></p>
<script>
const $=i=>document.getElementById(i),L=[...document.querySelectorAll("tbody tr")];
function f(){{let n=0;for(const r of L){{const v=(!$("s").value||r.dataset.s===$("s").value)
&&r.textContent.toLowerCase().includes($("q").value.toLowerCase())
&&(!$("c").checked||r.cells[2].textContent.trim()!=="");r.hidden=!v;n+=v}}$("n").textContent=n+" affichée(s)"}}
for(const i of ["s","q","c"])$(i).addEventListener("input",f);f();
</script></body></html>"""
    with open(chemin, "w", encoding="utf-8") as f:
        f.write(page)


# ----------------------------------------------------------- Ligne de commande

def main(argv=None):
    p = argparse.ArgumentParser(description="Détecte les entreprises sans site web ou au site défaillant.")
    source = p.add_mutually_exclusive_group(required=True)
    source.add_argument("--ville", nargs="+", help="commune(s) à analyser via OpenStreetMap")
    source.add_argument("--csv", help="fichier CSV d'entreprises (colonne « nom » obligatoire)")
    p.add_argument("--pays", default="fr", help="code pays de la commune (défaut : fr ; vide : tous)")
    p.add_argument("--categories", nargs="+", choices=CATEGORIES, default=list(CATEGORIES), metavar="CATEGORIE",
                   help="parmi : " + ", ".join(CATEGORIES))
    p.add_argument("--chaines", action="store_true", help="inclure les enseignes de chaînes")
    p.add_argument("--contactables", action="store_true",
                   help="ignorer les fiches sans site, téléphone, e-mail ni réseau social")
    p.add_argument("--tout", action="store_true", help="garder aussi les sites fonctionnels dans le rapport")
    p.add_argument("--sans-deviner", action="store_true", help="ne pas chercher un site aux adresses probables")
    p.add_argument("--limite", type=int, help="nombre maximal d'entreprises à analyser")
    p.add_argument("--delai", type=float, default=12, help="délai par requête, en secondes (défaut : 12)")
    p.add_argument("--paralleles", type=int, default=16, help="vérifications simultanées (défaut : 16)")
    p.add_argument("--sortie", default="resultats", help="préfixe des fichiers produits (défaut : resultats)")
    p.add_argument("--nominatim-url", default=NOMINATIM, help=argparse.SUPPRESS)
    p.add_argument("--overpass-url", nargs="+", default=OVERPASS, help=argparse.SUPPRESS)
    a = p.parse_args(argv)
    if a.paralleles < 1 or a.delai <= 0 or (a.limite is not None and a.limite < 1):
        p.error("--paralleles, --delai et --limite doivent être positifs")
    if a.csv and os.path.abspath(a.csv) == os.path.abspath(a.sortie + ".csv"):
        p.error("--sortie écraserait le fichier d'entrée")

    try:
        if a.ville:
            entreprises = [e for ville in a.ville for e in depuis_osm(
                ville, a.pays, a.categories, a.chaines, a.nominatim_url, a.overpass_url)]
        else:
            entreprises = depuis_csv(a.csv)
        if a.contactables:
            entreprises = [e for e in entreprises if e.site or e.telephone or e.email or e.reseaux]
        entreprises = entreprises[:a.limite]
        if not entreprises:
            raise ErreurOutil("Aucune entreprise à analyser.")
        verifier_connexion(a.delai)
    except ErreurOutil as erreur:
        print(f"Erreur : {erreur}", file=sys.stderr)
        return 1

    print(f"{len(entreprises)} entreprises à vérifier…", file=sys.stderr)
    with ThreadPoolExecutor(a.paralleles) as pool:
        taches = {pool.submit(evaluer, e, a.delai, not a.sans_deviner): e for e in entreprises}
        for i, tache in enumerate(as_completed(taches), 1):
            try:
                tache.result()
            except Exception as erreur:  # une fiche bizarre ne doit pas perdre tout le travail
                e = taches[tache]
                e.statut, e.detail = "a_verifier", f"erreur interne : {erreur!r}"
            if i % 25 == 0 or i == len(entreprises):
                print(f"  {i}/{len(entreprises)}", file=sys.stderr)

    ordre = list(STATUTS)
    entreprises.sort(key=lambda e: (ordre.index(e.statut), not (e.telephone or e.email), simplifier(e.nom)))
    for s, libelle in STATUTS.items():
        print(f"{sum(e.statut == s for e in entreprises):5}  {libelle}")
    retenues = entreprises if a.tout else [e for e in entreprises if e.statut != "ok"]
    ecrire_csv(retenues, a.sortie + ".csv")
    ecrire_html(retenues, a.sortie + ".html")
    print(f"Rapports : {a.sortie}.csv et {a.sortie}.html")
    return 0


if __name__ == "__main__":
    sys.exit(main())
