"""Vedic (sidereal, Lahiri) birth chart calculator. Free, works offline.
Birth chart:  .venv/bin/python kundali.py chart "1990-08-15 06:30" Asia/Kolkata 19.076 72.8777 [out.svg]
Any year's planet calendar:  .venv/bin/python kundali.py year 2027 > "Planet calendar 2027.md"
Coming dates: .venv/bin/python kundali.py next 2027-01-13 4 Kark   (India time, 4 days from that date, seen from that rashi)
Check:        .venv/bin/python kundali.py test
Choices: Lahiri ayanamsa, whole-sign houses, mean Rahu/Ketu, 365.25-day dasha year. Other sites may choose differently."""
import sys
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
import swisseph as swe

SIGNS = ["Mesh", "Vrishabh", "Mithun", "Kark", "Simha", "Kanya", "Tula", "Vrishchik", "Dhanu", "Makar", "Kumbh", "Meen"]
ENGLISH = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
       "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha",
       "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
DASHA = [("Ketu", 7), ("Shukra", 20), ("Surya", 6), ("Chandra", 10), ("Mangal", 7), ("Rahu", 18), ("Guru", 16), ("Shani", 19), ("Budh", 17)]
TITHI = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi",
         "Dwadashi", "Trayodashi", "Chaturdashi"]
YOGA = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva",
        "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyan", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla",
        "Brahma", "Indra", "Vaidhriti"]
KARANA = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti (Bhadra)"]
VARA = ["Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar", "Ravivar"]
BODIES = {"Surya": swe.SUN, "Chandra": swe.MOON, "Mangal": swe.MARS, "Budh": swe.MERCURY, "Guru": swe.JUPITER, "Shukra": swe.VENUS,
          "Shani": swe.SATURN, "Rahu": swe.MEAN_NODE}
SID = swe.FLG_MOSEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
swe.set_sid_mode(swe.SIDM_LAHIRI)


def jd(t):
    u = t.astimezone(timezone.utc)
    return swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60 + u.second / 3600)


def when(j, tz):
    return (datetime(2000, 1, 1, 12, tzinfo=timezone.utc) + timedelta(days=j - 2451545.0)).astimezone(ZoneInfo(tz))


def pos(name, j):
    """Sidereal longitude and speed (negative = retrograde)."""
    if name == "Ketu":
        lon, sp = pos("Rahu", j)
        return (lon + 180) % 360, sp
    r = swe.calc_ut(j, BODIES[name], SID)[0]
    return r[0], r[3]


def nakshatra(lon):
    n = lon * 27 / 360
    return int(n), int(n % 1 * 4) + 1


def dashas(moon, birth):
    """Vimshottari: 9 main periods, the first one already partly used at birth."""
    n = moon * 27 / 360
    i, start, out = int(n) % 9, birth - timedelta(days=n % 1 * DASHA[int(n) % 9][1] * 365.25), []
    for k in range(9):
        lord, years = DASHA[(i + k) % 9]
        end = start + timedelta(days=years * 365.25)
        sub, s = [], start
        for m in range(9):
            l2, y2 = DASHA[(i + k + m) % 9]
            e = s + timedelta(days=years * y2 / 120 * 365.25)
            sub.append((l2, s, e))
            s = e
        out.append((lord, start, end, sub))
        start = end
    return out


def panchang(j, local):
    s, m = pos("Surya", j)[0], pos("Chandra", j)[0]
    d = (m - s) % 360
    t, k = int(d / 12), int(d / 6)
    name = "Purnima" if t == 14 else "Amavasya" if t == 29 else ("Shukla " if t < 15 else "Krishna ") + TITHI[t % 15]
    kar = "Kimstughna" if k == 0 else ["Shakuni", "Chatushpada", "Naga"][k - 57] if k > 56 else KARANA[(k - 1) % 7]
    return {"Tithi": name, "Nakshatra": NAK[nakshatra(m)[0]], "Yoga": YOGA[int((s + m) % 360 * 27 / 360)], "Karana": kar,
            "Vara (weekday)": VARA[local.weekday()] + " (changes at sunrise, not midnight)"}


def chart(text, tz, lat, lon):
    if not (-66 <= lat <= 66 and -180 <= lon <= 180):
        sys.exit("Latitude must be -66..66 and longitude -180..180")
    birth = datetime.fromisoformat(text).replace(tzinfo=ZoneInfo(tz))
    j = jd(birth)
    lagna = swe.houses_ex(j, lat, lon, b"W", SID)[1][0]
    planets = {}
    for p in [*BODIES, "Ketu"]:
        x, sp = pos(p, j)
        planets[p] = {"lon": x, "sign": int(x / 30), "house": (int(x / 30) - int(lagna / 30)) % 12 + 1, "nak": nakshatra(x),
                      "retro": sp < 0 and p not in ("Rahu", "Ketu"), "d9": int(x * 108 / 360) % 12}
    return {"birth": birth, "lagna": lagna, "planets": planets, "panchang": panchang(j, birth), "dasha": dashas(planets["Chandra"]["lon"], birth)}


def svg(c):
    """North Indian chart: house 1 is the top diamond, houses run anticlockwise, the number is the sign."""
    at = [(200, 100), (100, 45), (45, 100), (100, 200), (45, 300), (100, 355), (200, 300), (300, 355), (355, 300), (300, 200), (355, 100), (300, 45)]
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" font-family="Arial" text-anchor="middle"><rect width="400" height="400" fill="#fffaf0"/>'
         '<path d="M4 4H396V396H4ZM4 4L396 396M396 4L4 396M200 4L396 200L200 396L4 200Z" fill="none" stroke="#a3461f" stroke-width="2"/>']
    for h, (x, y) in enumerate(at, 1):
        names = [{"Shani": "Sha", "Shukra": "Shu"}.get(p, p[:2]) + ("(R)" if v["retro"] else "") for p, v in c["planets"].items() if v["house"] == h]
        rows = [" ".join(names[i:i + 2]) for i in range(0, len(names), 2)]
        o.append(f'<text x="{x}" y="{y - 8}" font-size="11" fill="#a3461f">{(int(c["lagna"] / 30) + h - 1) % 12 + 1}</text>')
        o += [f'<text x="{x}" y="{y + 7 + 13 * i}" font-size="12">{r}</text>' for i, r in enumerate(rows)]
    return "\n".join(o) + "</svg>"


def deg(x):
    m = int(x % 30 * 60)
    return f"{m // 60:2d}°{m % 60:02d}'"


def show(c, now=None):
    now = now or datetime.now(timezone.utc)
    li, moon, mars = int(c["lagna"] / 30), c["planets"]["Chandra"]["sign"], c["planets"]["Mangal"]["house"]
    print(f"Birth: {c['birth']:%d %b %Y %H:%M %Z}\nLagna (rising sign): {SIGNS[li]} ({ENGLISH[li]}) {deg(c['lagna'])}\nMoon rashi: {SIGNS[moon]} ({ENGLISH[moon]})\n")
    print(f"{'Planet':9}{'Sign':11}{'Degree':9}{'House':7}{'Nakshatra':20}{'Pada':6}{'D9 (Navamsa)'}")
    for p, v in c["planets"].items():
        print(f"{p:9}{SIGNS[v['sign']]:11}{deg(v['lon']):9}{v['house']:<7}{NAK[v['nak'][0]]:20}{v['nak'][1]:<6}{SIGNS[v['d9']]}{'   retrograde' if v['retro'] else ''}")
    print("\nPanchang at birth")
    for k, v in c["panchang"].items():
        print(f"  {k}: {v}")
    print("\nVimshottari dasha")
    for lord, a, b, sub in c["dasha"]:
        cur = a <= now < b
        print(f"  {lord:8} {a:%d %b %Y} to {b:%d %b %Y}{'   <- now' if cur else ''}")
        if cur:
            print("\n".join(f"      {l:8} until {e:%d %b %Y}" + ("   <- now" if s <= now < e else "") for l, s, e in sub))
    gap = (int(pos("Shani", jd(now))[0] / 30) - moon) % 12
    print(f"\nMangal (Mars) dosha by the common rule (house 1, 2, 4, 7, 8 or 12 from lagna): {'yes' if mars in (1, 2, 4, 7, 8, 12) else 'no'}")
    print(f"Sade Sati now: {'yes, part ' + str({11: 1, 0: 2, 1: 3}[gap]) + ' of 3' if gap in (11, 0, 1) else 'no'}")


def cross(f, a, b):
    """Moment between a and b when f changes value."""
    v = f(a)
    while b - a > 1e-5:
        m = (a + b) / 2
        a, b = (m, b) if f(m) == v else (a, m)
    return b


def events(a, z):
    """Sign changes, retrograde turns and full/new moons between two moments: (moment, planet or moon name, text, sign or None)."""
    days, rows, turns, moons = [a + i for i in range(round(z - a) + 1)], [], [], []
    for p in [*BODIES, "Ketu"]:
        if p == "Chandra":
            continue
        s, r = lambda j: int(pos(p, j)[0] / 30), lambda j: pos(p, j)[1] < 0
        for d in days[:-1]:
            if s(d) != s(d + 1):
                j = cross(s, d, d + 1)
                rows.append((j, p, f"{SIGNS[s(j)]} ({ENGLISH[s(j)]}){' moving backwards' if r(j) and p not in ('Rahu', 'Ketu') else ''}", s(j)))
            if p not in ("Surya", "Rahu", "Ketu") and r(d) != r(d + 1):
                j = cross(r, d, d + 1)
                turns.append((j, p, "retrograde (vakri) starts" if r(j) else "direct (margi) again", s(j)))
    for d in days[:-1]:
        for want, name in ((14, "Purnima"), (29, "Amavasya")):
            f = lambda j: ((pos("Chandra", j)[0] - pos("Surya", j)[0] - (want + 1) * 12) % 360) < 180
            if not f(d) and f(d + 1):
                moons.append((cross(f, d, d + 1), name, "ends", None))
    return sorted(rows), sorted(turns), sorted(moons)


def coming(day, n, rashi, tz="Asia/Kolkata"):
    """BIG = Shani, Guru, Rahu, Ketu, or Surya changing sign. The rest is small."""
    a = jd(datetime.fromisoformat(day).replace(tzinfo=ZoneInfo(tz)))
    rows, turns, moons = events(a, a + n)
    print(f"{n} days from {day}, India time, seen from {rashi}:")
    for j, p, text, sign in sorted(rows + turns + moons):
        big = "BIG  " if p in ("Shani", "Guru", "Rahu", "Ketu", "Surya") else "small"
        house = "" if sign is None else f" | house {(sign - SIGNS.index(rashi)) % 12 + 1} from {rashi}"
        print(f"{big} | {when(j, tz):%a %d %b %Y, %I:%M %p} | {p} {'enters ' if (j, p, text, sign) in rows else ''}{text}{house}")
    if not rows + turns + moons:
        print("nothing")


def year(y, tz="Asia/Kolkata"):
    a, z = jd(datetime(y, 1, 1, tzinfo=ZoneInfo(tz))), jd(datetime(y + 1, 1, 1, tzinfo=ZoneInfo(tz)))
    fmt = lambda j: f"{when(j, tz):%d %b %Y, %I:%M %p}"
    print(f"# Planet calendar {y} (India time)\n\nMade by kundali.py: sidereal zodiac, Lahiri ayanamsa, mean Rahu/Ketu. Sites using another ayanamsa can differ.\n\n## On 1 January")
    for p in [*BODIES, "Ketu"]:
        x, sp = pos(p, a)
        print(f"- {p}: {SIGNS[int(x / 30)]}{' (retrograde)' if sp < 0 and p not in ('Rahu', 'Ketu') else ''}")
    print("\n## Planets changing sign (gochar)\n\n| Date | Planet | Enters |\n|---|---|---|")
    rows, turns, moons = events(a, z)
    table = lambda e: "\n".join(f"| {fmt(j)} | {p} | {t} |" for j, p, t, _ in e)
    print(table(rows))
    print("\n## Retrograde (vakri) dates\n\n| Date | Planet | Change |\n|---|---|---|\n" + table(turns))
    print("\n## Purnima and Amavasya (exact moment they end)\n\n| Date | Type |\n|---|---|\n" + "\n".join(f"| {fmt(j)} | {n} |" for j, n, _, _ in moons))
    print("\nA festival or fast can fall on the day before, because the tithi at sunrise or evening decides it. Check a Panchang for festival days.\n\n## Eclipses in the world (peak time)\n")
    for kind, fn in (("Solar", swe.sol_eclipse_when_glob), ("Lunar", swe.lun_eclipse_when)):
        j = a
        while True:
            flag, tm = fn(j, swe.FLG_MOSEPH, 0)
            if tm[0] >= z:
                break
            typ = next((n for b, n in ((swe.ECL_TOTAL, "total"), (swe.ECL_ANNULAR, "annular"), (swe.ECL_PARTIAL, "partial"), (swe.ECL_PENUMBRAL, "penumbral")) if flag & b), "hybrid")
            print(f"- {fmt(tm[0])}: {kind}, {typ}. Check separately if it is visible in India.")
            j = tm[0] + 10


def test():
    c = chart("2000-01-01 12:00", "UTC", 28.6, 77.2)
    assert abs(swe.get_ayanamsa_ut(2451545.0) - 23.853) < .01
    assert c["planets"]["Surya"]["sign"] == 8 and c["panchang"]["Tithi"].startswith("Krishna")
    assert sum(y for _, y in DASHA) == 120 and len(NAK) == len(YOGA) == 27
    d = c["dasha"]
    assert d[0][1] <= c["birth"] < d[0][2] and all(x[2] == y[1] for x, y in zip(d, d[1:]))
    assert abs((d[0][3][-1][2] - d[0][2]).total_seconds()) < 5
    # sunrise: the Sun is on the eastern horizon, so lagna = Sun
    r = swe.rise_trans(jd(datetime(2027, 3, 21, 0, tzinfo=ZoneInfo("Asia/Kolkata"))), swe.SUN, swe.CALC_RISE | swe.BIT_DISC_CENTER | swe.BIT_NO_REFRACTION, (77.2, 28.6, 0), 0, 0, swe.FLG_MOSEPH)[1][0]
    assert abs((swe.houses_ex(r, 28.6, 77.2, b"W", SID)[1][0] - pos("Surya", r)[0] + 180) % 360 - 180) < .1
    a = jd(datetime(2027, 6, 2, tzinfo=ZoneInfo("Asia/Kolkata")))
    assert [(p, x) for _, p, _, x in events(a, a + 2)[0]] == [("Shani", 0)]   # published: Shani enters Mesh on 3 June 2027
    print("ok")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["chart"] and len(a) in (5, 6):
        c = chart(a[1], a[2], float(a[3]), float(a[4]))
        show(c)
        if len(a) == 6:
            open(a[5], "w").write(svg(c))
    elif a[:1] == ["year"] and len(a) == 2:
        year(int(a[1]))
    elif a[:1] == ["next"] and len(a) == 4 and a[3] in SIGNS:
        coming(a[1], int(a[2]), a[3])
    elif a == ["test"]:
        test()
    else:
        sys.exit(__doc__)
