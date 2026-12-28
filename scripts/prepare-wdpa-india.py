import json
import os
import shapefile
from collections import Counter

DATA_DIR = r"G:\naturexpress-production\data\wdpa-india"
OUT_PATH = os.path.join(DATA_DIR, "india-pa-dec2026.ndjson")
SOURCE_VERSION = "WDPA_WDOECM_Dec2026_IND"

CORE_EXACT = {
    "National Park",
    "Wildlife Sanctuary",
    "Wildlife Sanctuary/ Bird Sanctuary",
    "Wildlife Sanctuary (Protected Area)",
    "Sanctuary",
    "Protected Area",
    "Protected Area and Reserve Forest",
    "UNESCO-MAB Biosphere Reserve",
    "World Heritage Site (natural or mixed)",
    "Wetland of International Importance (Ramsar Site)",
    "Biodiversity Heritage Site",
    "Conservation Reserve",
    "Community Reserve",
}

BUFFER_EXACT = {
    "Eco-Sensitive Zones",
    "Eco-Sensitive Zone",
    "Notified Wetland under Wetland Rules 2017",
    "Wetland notified under the Wetlands (Conservation and Management) Rules 2017",
}

def round_coords(obj):
    if isinstance(obj, (int, float)):
        return round(float(obj), 6)
    if isinstance(obj, (list, tuple)):
        return [round_coords(x) for x in obj]
    return obj

def to_multipolygon(geo):
    gtype = geo.get("type")
    coords = geo.get("coordinates")
    if not coords:
        return None
    if gtype == "Polygon":
        return {"type": "MultiPolygon", "coordinates": [round_coords(coords)]}
    if gtype == "MultiPolygon":
        return {"type": "MultiPolygon", "coordinates": round_coords(coords)}
    return None

def main():
    seen_ids = set()
    kept = []
    severity_counts = Counter()
    skipped_geom = 0

    for part in range(3):
        shp_path = os.path.join(
            DATA_DIR, f"part{part}", "WDPA_WDOECM_Dec2026_Public_IND_shp-polygons.shp"
        )
        sf = shapefile.Reader(shp_path, encoding="utf-8", encodingErrors="replace")
        fields = [f[0] for f in sf.fields[1:]]

        for sr in sf.iterShapeRecords():
            rec = dict(zip(fields, sr.record))
            desig_eng = (rec.get("DESIG_ENG") or "").strip()
            if desig_eng in CORE_EXACT:
                severity = "core"
            elif desig_eng in BUFFER_EXACT:
                severity = "buffer"
            else:
                continue

            site_id = str(rec.get("SITE_ID") or "").strip()
            site_pid = str(rec.get("SITE_PID") or "").strip()
            wdpa_id = site_pid if site_id in seen_ids and site_pid else (site_id or site_pid)
            if not wdpa_id:
                continue
            # Ensure global uniqueness if SITE_PID also repeats
            base_id = wdpa_id
            suffix = 2
            while wdpa_id in seen_ids:
                wdpa_id = f"{base_id}_{suffix}"
                suffix += 1
            seen_ids.add(wdpa_id)

            mp = to_multipolygon(sr.shape.__geo_interface__)
            if not mp:
                skipped_geom += 1
                continue

            name = (rec.get("NAME_ENG") or rec.get("NAME") or f"WDPA {wdpa_id}").strip()
            iucn = (rec.get("IUCN_CAT") or "").strip() or None
            iso3 = (rec.get("ISO3") or "IND").strip() or "IND"

            kept.append({
                "wdpa_id": wdpa_id,
                "name": name,
                "designation": desig_eng,
                "iucn_cat": iucn,
                "iso3": iso3,
                "severity": severity,
                "source_version": SOURCE_VERSION,
                "geometry": mp,
            })
            severity_counts[severity] += 1

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        for row in kept:
            f.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")) + "\n")

    size_mb = os.path.getsize(OUT_PATH) / 1024 / 1024
    print(f"WROTE: {len(kept)} polygons ({dict(severity_counts)}), skipped_geom={skipped_geom}, size={size_mb:.2f} MB")
    print(f"FILE: {OUT_PATH}")

    # Verify well-known coffee/biodiversity parks are included
    targets = ["silent valley", "nagarhole", "bandipur", "periyar", "wayanad", "kaziranga", "western ghats", "bhadra", "kudremukh"]
    for t in targets:
        matches = [r["name"] + f" ({r['designation']}, {r['severity']})" for r in kept if t in r["name"].lower()]
        if matches:
            print(f"  MATCH [{t}]: {matches[0]}" + (f" (+{len(matches)-1} more)" if len(matches) > 1 else ""))

if __name__ == "__main__":
    main()
