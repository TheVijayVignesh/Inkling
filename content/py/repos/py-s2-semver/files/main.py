from semver.errors import InvalidVersion
from semver.version import Version

texts = ["1.10.0", "1.2.0", "1.2.0-rc.10", "1.2.0-rc.2", "1.2.0-alpha", "1.2.0", "0.9.9"]
versions = [Version.parse(t) for t in texts]
print("sorted:", [str(v) for v in sorted(versions)])
print("unique:", len(set(versions)), "of", len(versions))
print("newest:", max(versions))

base = Version.parse("2.4.1")
for part in ("patch", "minor", "major"):
    print(f"bump {part}:", base.bump(part))

for bad in ["1.2", "01.2.3", "1.2.3-"]:
    try:
        Version.parse(bad)
    except InvalidVersion as err:
        print("rejected:", err.text)
