"""Kundali page.  Run: .venv/bin/python server.py   then open http://localhost:8016   (a host sets PORT, then it opens to the internet)
Check: .venv/bin/python server.py test      Birth details are never saved or logged.
Files for GitHub: .venv/bin/python server.py pack"""
import gzip, io, json, os, shutil, sys, threading, zipfile
from datetime import datetime, timezone
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zoneinfo import ZoneInfo, available_timezones
import swisseph as swe
import kundali as K

ZONES, LOCK = available_timezones(), threading.Lock()
HERE = Path(__file__).parent
# every file that visitors or GitHub may see; nothing else in this folder is ever sent
PUBLIC = ["server.py", "kundali.py", "requirements.txt", "render.yaml", "README.md", "LICENSE"] + [f"site/{f}" for f in (
    "index.html", "shop.html", "wallpaper.html", "guru-mantra-wallpaper.jpg", "privacy.html", "style.css", "app.js", "sky.js", "places.json", "vendor/three.js", "vendor/three-LICENSE.txt", "vendor/Baloo2.ttf", "vendor/Baloo2-OFL.txt")]
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8", ".jpg": "image/jpeg", ".zip": "application/zip"}


def no_time(date, tz, lat, lon, now):
    """Birth time not known: houses are counted from the Moon sign (Chandra Kundali), and only facts true all day are given as sure."""
    ends = [K.chart(f"{date} {t}", tz, lat, lon) for t in ("00:00", "12:00", "23:59")]
    signs = [c["planets"]["Chandra"]["sign"] for c in ends]
    uniq = lambda f, cs: list(dict.fromkeys(f(c) for c in cs))
    running = lambda c: next((l for l, a, b, _ in c["dasha"] if a <= now < b), None)

    def view(sign):
        cs = [c for c, s in zip(ends, signs) if s == sign]
        c = ends[1] if signs[1] == sign else cs[0]
        planets = {p: {**v, "house": (v["sign"] - sign) % 12 + 1, "moved": p != "Chandra" and len({e["planets"][p]["sign"] for e in ends}) > 1} for p, v in c["planets"].items()}
        planets["Chandra"]["lon"] = sign * 30 + 15 if len(cs) < 3 else planets["Chandra"]["lon"]   # only used to place the Moon in the picture
        lords = uniq(running, cs)
        # one end of a split day is the exact sign change, so take the star there from the sign edge
        naks = uniq(lambda c: c["planets"]["Chandra"]["nak"][0], cs)
        edge = int(sign * 30 * 27 / 360 + 1e-9) if sign == signs[2] else int((sign * 30 + 30) * 27 / 360 - 1e-9)
        if len(cs) < 3 and edge not in naks:
            naks.append(edge)
        return {"unknown": True, "lagna": sign * 30, "planets": planets, "naks": sorted(naks), "tithis": uniq(lambda c: c["panchang"]["Tithi"], ends),
                "panchang": c["panchang"], "sadesati": sadesati(sign, now), "period": lords[0] if len(lords) == 1 and len(cs) == 3 else None}

    out = view(signs[1])
    if signs[0] != signs[2]:
        a, b = (K.jd(c["birth"]) for c in (ends[0], ends[2]))
        out["other"] = view(signs[0] if signs[1] != signs[0] else signs[2])
        out["other"]["change"] = out["change"] = f"{K.when(K.cross(lambda j: int(K.pos('Chandra', j)[0] / 30), a, b), tz):%I:%M %p}".lstrip("0")
        out["first"], out["other"]["first"] = signs[1] == signs[0], signs[1] != signs[0]
    return out


def sadesati(moon, now):
    return {11: 1, 0: 2, 1: 3}.get((int(K.pos("Shani", K.jd(now))[0] / 30) - moon) % 12, 0)


def result(q):
    """Birth details in, chart out. A date without a time is fine. ValueError when the details are wrong."""
    try:
        timed = len(q["time"]) > 10
        t, tz, lat, lon = datetime.strptime(q["time"], "%Y-%m-%d %H:%M" if timed else "%Y-%m-%d"), q["tz"], float(q["lat"]), float(q["lon"])
    except (KeyError, TypeError, ValueError):
        raise ValueError("details")
    if tz not in ZONES or not (-66 <= lat <= 66 and -180 <= lon <= 180):
        raise ValueError("place")
    now = datetime.now(timezone.utc)
    if t.year < 1900 or t.replace(tzinfo=ZoneInfo(tz)) > now:
        raise ValueError("date")
    with LOCK:
        swe.set_sid_mode(swe.SIDM_LAHIRI)   # the library keeps this setting per thread
        if not timed:
            return no_time(q["time"], tz, lat, lon, now)
        c = K.chart(q["time"], tz, lat, lon)
        sade = sadesati(c["planets"]["Chandra"]["sign"], now)
    day = lambda d: d.strftime("%Y-%m-%d")
    return {"lagna": c["lagna"], "planets": c["planets"], "panchang": c["panchang"],
            "sadesati": sade, "mangal": c["planets"]["Mangal"]["house"] in (1, 2, 4, 7, 8, 12),
            "dasha": [{"lord": l, "from": day(a), "to": day(b), "now": a <= now < b,
                       "sub": [{"lord": m, "to": day(e), "now": s <= now < e} for m, s, e in sub]} for l, a, b, sub in c["dasha"]]}


@lru_cache(maxsize=64)
def packed(name, mtime):
    if name == "source.zip":   # the AGPL asks us to offer the running code to visitors
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
            for f in PUBLIC:
                z.write(HERE / f, f)
        return buf.getvalue()
    return gzip.compress((HERE / "site" / name).read_bytes())


class Page(BaseHTTPRequestHandler):
    timeout = 20   # a visitor who stops half way must not hold a thread

    def log_message(self, *a):
        pass   # we keep no visit log

    def reply(self, code, kind, body, **more):
        self.send_response(code)
        for k, v in {"Content-Type": kind, "Content-Length": len(body), "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", **more}.items():
            self.send_header(k.replace("_", "-"), str(v))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_GET(self):
        name = self.path.split("?")[0].lstrip("/") or "index.html"
        if name != "source.zip" and f"site/{name}" not in PUBLIC:   # only listed files can ever be opened
            return self.reply(404, "text/plain", b"Page not found")
        mtime = 0 if name == "source.zip" else (HERE / "site" / name).stat().st_mtime_ns
        tag = f'"{mtime:x}"'
        if mtime and self.headers.get("If-None-Match", "").removeprefix("W/") == tag:
            self.send_response(304)
            self.send_header("ETag", tag)
            return self.end_headers()
        zipped = {} if name == "source.zip" else {"Content_Encoding": "gzip", "ETag": tag}
        self.reply(200, TYPES[Path(name).suffix], packed(name, mtime), Cache_Control="no-cache", **zipped)

    do_HEAD = do_GET

    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if self.path != "/api/kundali" or not 0 < n < 1000:
                raise ValueError("details")
            q = json.loads(self.rfile.read(n))
            if not isinstance(q, dict):
                raise ValueError("details")
            code, out = 200, result(q)
        except ValueError as e:
            code, out = 400, {"error": str(e) if str(e) in ("date", "place") else "details"}
        b = json.dumps(out).encode()
        self.reply(code, "application/json", b, Cache_Control="no-store")


def test():
    ok = {"time": "1990-08-15 06:30", "tz": "Asia/Kolkata", "lat": 19.076, "lon": 72.8777}
    want, got = K.chart(ok["time"], ok["tz"], ok["lat"], ok["lon"]), []
    th = threading.Thread(target=lambda: got.append(result(ok)))   # a new thread, as in the real server
    th.start(); th.join()
    assert got[0]["lagna"] == want["lagna"] and got[0]["planets"] == want["planets"]
    for bad in ({"time": "1990-02-30 06:30"}, {"time": "2999-01-01 00:00"}, {"time": "1800-01-01 00:00"}, {"tz": "../etc"}, {"lat": 80}, {"lat": "nan"}, {"lon": None}):
        try:
            result({**ok, **bad})
        except ValueError:
            continue
        raise AssertionError(bad)
    # no birth time: every moment of the day must fit what we show, on 60 different days
    split = 0
    for n in range(60):
        d = f"{1950 + n}-{n % 12 + 1:02d}-{n % 28 + 1:02d}"
        r = result({**ok, "time": d})
        views = [r] + ([r["other"]] if "other" in r else [])
        split += len(views) - 1
        for h in range(24):
            c = K.chart(f"{d} {h:02d}:30", ok["tz"], ok["lat"], ok["lon"])
            v = next(v for v in views if v["planets"]["Chandra"]["sign"] == c["planets"]["Chandra"]["sign"])
            assert c["planets"]["Chandra"]["nak"][0] in v["naks"] and c["panchang"]["Tithi"] in v["tithis"], (d, h)
            assert v["planets"]["Chandra"]["house"] == 1 and v["lagna"] == v["planets"]["Chandra"]["sign"] * 30
    assert split > 10
    assert result({**ok, "time": "2026-01-14"})["planets"]["Surya"]["moved"]   # Makar Sankranti
    places = json.loads((Path(__file__).parent / "site/places.json").read_text())
    assert all(len(p) == 6 and p[5] in ZONES and -66 <= p[3] <= 66 for p in places) and len({(p[1], p[2]) for p in places}) == len(places)
    assert all(6 < p[3] < 36 and 68 < p[4] < 97.5 for p in places if p[5] == "Asia/Kolkata")
    print("ok", len(places), "places")


if __name__ == "__main__":
    if sys.argv[1:] == ["test"]:
        test()
    elif sys.argv[1:] == ["pack"]:
        for f in PUBLIC:
            to = HERE / "Upload to GitHub" / f
            to.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(HERE / f, to)
        print("ok", len(PUBLIC), "files")
    else:
        port = os.environ.get("PORT")
        print("Open http://localhost:8016   (press Control+C to stop)" if not port else "started", flush=True)
        ThreadingHTTPServer(("0.0.0.0", int(port)) if port else ("127.0.0.1", 8016), Page).serve_forever()
