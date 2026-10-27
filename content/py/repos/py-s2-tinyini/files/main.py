from tinyini.errors import IniError
from tinyini.reader import load, loads

config = load("settings.ini")
for section, values in config.items():
    print(f"[{section}]")
    for key, value in values.items():
        print(f"  {key} = {value!r}")

print("port + 1 =", config["server"]["port"] + 1)

for broken in ["[a]\nx = 1\n[a]", "x = 1", "[a\nx = 1", "[a]\nnonsense"]:
    try:
        loads(broken)
    except IniError as err:
        print(f"{type(err).__name__}: {err}")
