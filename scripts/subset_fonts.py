"""Subset the Japanese fonts to only the characters Kaname uses, so the app stays small and works offline.

Run after adding new Japanese text:  npm run fonts
Needs: pip install fonttools brotli   (and npm, to download the font packages)
"""
import pathlib, subprocess, tarfile, tempfile, glob
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "fonts"
FONTS = {
    "yuji-syuku.woff2": ("@expo-google-fonts/yuji-syuku", "YujiSyuku_400Regular.ttf"),
    "shippori-mincho-700.woff2": ("@expo-google-fonts/shippori-mincho", "ShipporiMincho_700Bold.ttf"),
    "shippori-mincho-800.woff2": ("@expo-google-fonts/shippori-mincho", "ShipporiMincho_800ExtraBold.ttf"),
    "zen-kaku-400.woff2": ("@expo-google-fonts/zen-kaku-gothic-new", "ZenKakuGothicNew_400Regular.ttf"),
    "zen-kaku-700.woff2": ("@expo-google-fonts/zen-kaku-gothic-new", "ZenKakuGothicNew_700Bold.ttf"),
}

def used_chars():
    text = ""
    for p in [ROOT / "index.html", *ROOT.glob("src/*.js"), *ROOT.glob("src/*.css")]:
        text += p.read_text(encoding="utf-8")
    chars = set(text)
    chars |= set(chr(c) for c in range(0x20, 0x7F))            # basic Latin
    chars |= set(chr(c) for c in range(0x3041, 0x3097))        # all hiragana
    chars |= set(chr(c) for c in range(0x30A1, 0x30FB))        # all katakana
    chars |= set("ー・、。「」！？–—…·×→")
    return "".join(sorted(chars))

def main():
    chars = used_chars()
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        for pkg in sorted({p for p, _ in FONTS.values()}):
            subprocess.run(["npm", "pack", pkg, "--silent"], cwd=tmp, check=True)
        for tgz in tmp.glob("*.tgz"):
            with tarfile.open(tgz) as t:
                t.extractall(tmp / tgz.stem)
        for out, (_, ttf) in FONTS.items():
            src = glob.glob(str(tmp / "**" / ttf), recursive=True)[0]
            opts = subset.Options()
            opts.flavor = "woff2"
            opts.layout_features = ["*"]
            f = subset.load_font(src, opts)
            s = subset.Subsetter(opts)
            s.populate(text=chars)
            s.subset(f)
            subset.save_font(f, str(OUT / out), opts)
            print(f"{out}: {(OUT / out).stat().st_size // 1024} KB")

if __name__ == "__main__":
    main()
