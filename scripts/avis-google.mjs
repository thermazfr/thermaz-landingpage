// Récupère la note et les avis de la fiche Google Thermaz et les écrit dans data/avis-google.json.
// Lancé chaque nuit par .github/workflows/avis-google.yml. Rien à modifier ici.
import { writeFile, mkdir, readFile } from "node:fs/promises";

const key = process.env.GOOGLE_PLACES_API_KEY;
const NAME = "thermaz";
// Avis à ne jamais afficher sur le site (nom de l'auteur, en minuscules)
const EXCLURE = ["theo danti", "ugodako"]; // ugodako : remplacé par l'avis de Valerie Mistral (Andy, 28/11/2026) // la fiche trouvée doit contenir ce mot
const SEARCH = process.env.GOOGLE_PLACE_QUERY || "Thermaz climatisation Salon-de-Provence";
if (!key) {
  console.error("Il manque le secret GOOGLE_PLACES_API_KEY dans GitHub.");
  process.exit(1);
}
const H = { "X-Goog-Api-Key": key, "Content-Type": "application/json" };

// 1. Trouver la fiche (si l'identifiant n'est pas fourni)
let placeId = process.env.GOOGLE_PLACE_ID;
if (!placeId) {
  const queries = [SEARCH, "Thermaz", "Thermaz Salon-de-Provence", "Thermaz climatisation plomberie", "+33 6 51 10 64 35", "06 51 10 64 35"];
  const seen = [];
  for (const q of queries) {
    const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { ...H, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber" },
      body: JSON.stringify({
        textQuery: q, languageCode: "fr", regionCode: "FR",
        includePureServiceAreaBusinesses: true, // Thermaz se déplace chez le client, sans adresse publique
        locationBias: { circle: { center: { latitude: 43.6403, longitude: 5.0973 }, radius: 50000 } }
      })
    });
    if (!r.ok) { console.error("Erreur Google (recherche) :", r.status, await r.text()); process.exit(1); }
    const places = (await r.json()).places || [];
    places.forEach(p => seen.push(`${p.displayName?.text} | ${p.formattedAddress ?? "sans adresse"} | ${p.websiteUri ?? "-"}`));
    const found = places.find(p =>
      (p.displayName?.text || "").toLowerCase().includes(NAME) || (p.websiteUri || "").toLowerCase().includes("thermaz.fr")
      || (p.nationalPhoneNumber || "").replace(/\D/g, "").endsWith("651106435"));
    if (found) {
      placeId = found.id;
      console.log(`Fiche trouvée avec "${q}" : ${found.displayName.text} (${placeId})`);
      console.log("Astuce : ajoute ce Place ID dans le secret GOOGLE_PLACE_ID pour aller plus vite.");
      break;
    }
  }
  if (!placeId) {
    console.error(`Aucune fiche "${NAME}" trouvée. Résultats vus :`);
    [...new Set(seen)].slice(0, 25).forEach(l => console.error("  - " + l));
    console.error("Solution : renseigner le secret GOOGLE_PLACE_ID (code ChIJ... de la fiche).");
    process.exit(1);
  }
}

// 2. Lire la note et les avis
const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}?languageCode=fr`, {
  headers: { ...H, "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,googleMapsUri,reviews" }
});
if (!res.ok) { console.error("Erreur Google (avis) :", res.status, await res.text()); process.exit(1); }
const p = await res.json();

// Google ne renvoie que 5 avis au plus, et parfois aucun : on GARDE les avis déjà reçus et on ajoute les nouveaux
// (25/11/2026 : une nuit sans avis avait vidé la liste du site). Les nouveaux passent devant ; un ancien avis
// perd sa date relative (« il y a un mois » ne serait plus vrai). Ordre choisi à la main conservé pour les anciens.
let avant = [];
try { avant = JSON.parse(await readFile("data/avis-google.json", "utf8")).reviews || []; } catch {}
const cle = r => (r.name || "").trim().toLowerCase() + "|" + (r.text || "").replace(/\s+/g, " ").trim().slice(0, 60).toLowerCase();
const frais = (p.reviews ?? []).filter(r => !EXCLURE.includes((r.authorAttribution?.displayName ?? "").trim().toLowerCase())).map(r => ({
  name: r.authorAttribution?.displayName ?? "Client Google",
  stars: r.rating ?? 5,
  when: r.relativePublishTimeDescription ?? "",
  text: (r.originalText?.text ?? r.text?.text ?? "").trim()
})).filter(r => r.text);
const connus = new Set(avant.map(cle));
const nouveaux = frais.filter(r => !connus.has(cle(r)));
const out = {
  placeId: p.id ?? placeId,
  name: p.displayName?.text ?? "Thermaz",
  rating: p.rating ?? null,
  count: p.userRatingCount ?? 0,
  url: p.googleMapsUri ?? null,
  updated: new Date().toISOString(),
  reviews: nouveaux.concat(avant.map(r => ({ ...r, when: "" })))
    .filter(r => !EXCLURE.includes((r.name || "").trim().toLowerCase())).slice(0, 40)
};

await mkdir("data", { recursive: true });
await writeFile("data/avis-google.json", JSON.stringify(out, null, 2) + "\n");
console.log(`OK : ${out.rating}/5, ${out.count} avis, ${out.reviews.length} affichés.`);
