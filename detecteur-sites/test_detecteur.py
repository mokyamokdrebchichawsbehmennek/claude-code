import csv
import json
import os
import socket
import ssl
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest import mock

import detecteur as d

VP = '<meta name="viewport" content="width=device-width">'
LONG = "Bienvenue à la boulangerie, pains et gâteaux faits maison. " * 5
PAGES = {
    "/": (200, VP + LONG),
    "/vieux": (200, LONG + "© 2009"),
    "/vendre": (200, "<h1>This domain is for sale</h1>"),
    "/nginx": (200, "<h1>Welcome to nginx!</h1>"),
    "/travaux": (200, "Site en construction"),
    "/vide": (200, "<html><body></body></html>"),
    "/appli": (200, VP + "<div id=app></div><script src=a.js></script>"),
    "/interdit": (403, ""),
    "/panne": (500, ""),
}
OSM = {"elements": [
    {"type": "node", "id": 1, "tags": {"name": "Chez Zoé", "shop": "bakery", "phone": "+33 4 00 00 00 00"}},
    {"type": "way", "id": 2, "tags": {"name": "Chaîne", "shop": "x", "brand": "Chaîne"}},
    {"type": "node", "id": 3, "tags": {"name": "Bar <b>", "amenity": "bar", "website": "https://facebook.com/bar"}},
]}


class Serveur(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/interne":
            self.send_response(302)
            self.send_header("Location", "http://169.254.169.254/")
            self.end_headers()
            return
        if self.path == "/coupe":
            self.connection.shutdown(socket.SHUT_RDWR)
            return
        if self.path.startswith("/nominatim"):
            code, corps = 200, json.dumps([{"osm_type": "relation", "osm_id": 7, "category": "boundary",
                                            "display_name": "Testville, France", "name": "Testville"}])
        else:
            code, corps = PAGES.get(self.path, (404, ""))
        self.repondre(code, corps)

    def do_POST(self):
        self.server.requete = self.rfile.read(int(self.headers["Content-Length"])).decode()
        self.repondre(200, json.dumps(OSM))

    def repondre(self, code, corps):
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(corps.encode())

    def log_message(self, *_):
        pass


class Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.env = mock.patch.dict(os.environ, {"no_proxy": "127.0.0.1", "NO_PROXY": "127.0.0.1"})
        cls.env.start()
        cls.serveur = ThreadingHTTPServer(("127.0.0.1", 0), Serveur)
        cls.base = f"http://127.0.0.1:{cls.serveur.server_port}"
        threading.Thread(target=cls.serveur.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serveur.shutdown()
        cls.serveur.server_close()
        cls.env.stop()

    def diag(self, chemin):
        return d.diagnostiquer(self.base + chemin, 3, lambda _: None, 0)[:2]

    def test_diagnostics(self):
        attendus = {"/vendre": ("site_hs", "vendre"), "/nginx": ("site_hs", "défaut"),
                    "/travaux": ("site_hs", "construction"), "/vide": ("site_hs", "vide"),
                    "/panne": ("site_hs", "500"), "/interdit": ("a_verifier", "403"),
                    "/coupe": ("a_verifier", "coupe"), "/vieux": ("site_degrade", "2009"),
                    "/": ("site_degrade", "HTTPS"), "/appli": ("site_degrade", "HTTPS"),
                    "/disparu": ("site_degrade", "périmé")}
        for chemin, (statut, extrait) in attendus.items():
            with self.subTest(chemin):
                obtenu, detail = self.diag(chemin)
                self.assertEqual(obtenu, statut)
                self.assertIn(extrait, detail)

    def test_page_https_saine(self):
        self.assertEqual(d.analyser_page(d.Reponse(200, "https://a.fr/", VP + LONG)), ("ok", ""))

    def test_mention_anodine_dans_une_vraie_page(self):
        page = VP + LONG * 5 + "Notre maison est en construction bois."
        self.assertEqual(d.analyser_page(d.Reponse(200, "https://a.fr/", page))[0], "ok")

    def test_erreurs(self):
        self.assertEqual(d.classer_erreur(socket.gaierror(socket.EAI_NONAME, ""))[0], "dns")
        self.assertEqual(d.classer_erreur(socket.gaierror(socket.EAI_AGAIN, ""))[0], "incertain")
        for code, genre in ((10, "certificat"), (62, "certificat"), (20, "incertain")):
            e = ssl.SSLCertVerificationError()
            e.verify_code = code
            self.assertEqual(d.classer_erreur(e)[0], genre)
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            port = s.getsockname()[1]
        self.assertIn("refusée", d.diagnostiquer(f"http://127.0.0.1:{port}/", 3, lambda _: None, 0)[1])

    def test_adresses_internes_refusees(self):
        with mock.patch("urllib.request.getproxies", return_value={}):
            for url in ("http://127.0.0.1/", "http://192.168.1.1/", "http://169.254.169.254/", "file:///etc/passwd"):
                with self.assertRaises(d.AdresseInterdite):
                    d.verifier_adresse_publique(url)

            def controle(url):
                if not url.startswith(self.base):
                    d.verifier_adresse_publique(url)
            self.assertEqual(d.diagnostiquer(self.base + "/interne", 3, controle, 0)[0], "a_verifier")

    def test_normaliser_url(self):
        self.assertEqual(d.normaliser_url("exemple.fr"), "https://exemple.fr/")
        self.assertEqual(d.normaliser_url("http://a.fr/x;http://b.fr"), "http://a.fr/x")
        self.assertEqual(d.normaliser_url("https://café.fr/é"), "https://xn--caf-dma.fr/%C3%A9")
        for mauvais in ("", "non", "javascript:alert(1)", "http://[x"):
            self.assertEqual(d.normaliser_url(mauvais), "")

    def test_site_devine(self):
        e = d.Entreprise("Chez Zoé", ville="Lyon", email="a@gmail.com")
        self.assertEqual(d.domaines_possibles(e), ["chezzoe.fr", "chezzoe.com", "chez-zoe.fr", "chez-zoe.com"])
        self.assertTrue(d.page_correspond(e, "<title>Chez Zoé</title>Lyon"))
        self.assertFalse(d.page_correspond(e, "<title>Chez Zoé</title>Marseille"))
        rep = d.Reponse(200, "https://chezzoe.fr/", "Chez Zoé, Lyon")
        with mock.patch.object(d, "diagnostiquer", return_value=("ok", "", rep)), \
                mock.patch.object(d, "domaine_existe", return_value=True):
            self.assertEqual(d.evaluer(e).statut, "ok")
        self.assertEqual(e.site, "https://chezzoe.fr/")

    def test_reseau_social_n_est_pas_un_site(self):
        e = d.evaluer(d.Entreprise("Bar", site="facebook.com/bar"), deviner=False)
        self.assertEqual((e.statut, e.site), ("reseaux_seulement", ""))
        self.assertFalse(d.hote_dans("https://notfacebook.com/", d.PLATEFORMES))

    def test_lecture_csv(self):
        with tempfile.TemporaryDirectory() as t:
            f = os.path.join(t, "e.csv")
            with open(f, "wb") as s:
                s.write("Raison sociale;Site Web;Téléphone\nCafé;cafe.fr;04\n;x.fr;\n".encode("cp1252"))
            r = d.depuis_csv(f)
            self.assertEqual([(e.nom, e.site, e.telephone) for e in r], [("Café", "cafe.fr", "04")])

    def test_formules_neutralisees(self):
        self.assertEqual(d.cellule("=1+1"), "'=1+1")
        self.assertEqual(d.cellule("+33 4 00"), "+33 4 00")

    def test_parcours_complet_osm(self):
        with tempfile.TemporaryDirectory() as t, mock.patch.object(d, "TEMOINS", (self.base + "/",)):
            prefixe = os.path.join(t, "r")
            self.assertEqual(d.main(["--ville", "Testville", "--sans-deviner", "--sortie", prefixe,
                                     "--nominatim-url", self.base + "/nominatim",
                                     "--overpass-url", "http://127.0.0.1:1/", self.base + "/overpass"]), 0)
            with open(prefixe + ".csv", encoding="utf-8-sig", newline="") as f:
                lignes = list(csv.DictReader(f, delimiter=";"))
            with open(prefixe + ".html", encoding="utf-8") as f:
                page = f.read()
        self.assertIn("3600000007", self.serveur.requete)
        self.assertEqual([(x["nom"], x["statut"]) for x in lignes],
                         [("Chez Zoé", "sans_site"), ("Bar <b>", "reseaux_seulement")])
        self.assertIn("Bar &lt;b&gt;", page)

    def test_dns_local_contredit_par_le_dns_public(self):
        for existe, statut in ((False, "site_hs"), (True, "a_verifier"), (None, "site_hs")):
            with self.subTest(existe), mock.patch.object(d, "domaine_existe", return_value=existe), \
                    mock.patch.object(d, "telecharger", side_effect=socket.gaierror(socket.EAI_NONAME, "")):
                self.assertEqual(d.diagnostiquer("http://a.fr/", 1, lambda _: None, 0)[0], statut)

    def test_arret_sans_internet(self):
        with mock.patch.object(d, "TEMOINS", ("http://127.0.0.1:1/",)), self.assertRaises(d.ErreurOutil):
            d.verifier_connexion(1)


if __name__ == "__main__":
    unittest.main()
