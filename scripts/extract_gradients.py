from PIL import Image
import sys

def color_dist(c1, c2):
    return sum(abs(a - b) for a, b in zip(c1, c2))

def png_to_exact_gradient(path, threshold=6):
    img = Image.open(path).convert("RGBA")
    w, h = img.size

    # Skip 1px .9.png stretch guides
    is_nine = path.endswith(".9.png")
    y_start = 1 if is_nine else 0
    y_end = h - 1 if is_nine else h
    height = y_end - y_start
    mid_x = w // 2

    pixels = [img.getpixel((mid_x, y)) for y in range(y_start, y_end)]
    stops = []

    def fmt(rgba, y_idx):
        r, g, b, a = rgba
        pct = round((y_idx / max(1, height - 1)) * 100, 2)
        col = f"rgba({r}, {g}, {b}, {round(a/255, 2)})" if a < 255 else f"#{r:02x}{g:02x}{b:02x}"
        return f"  {col} {pct}%"

    stops.append(fmt(pixels[0], 0))

    for i in range(1, len(pixels) - 1):
        prev_c, curr_c, next_c = pixels[i - 1], pixels[i], pixels[i + 1]

        # Sharp jump (gloss split or highlight line)
        if color_dist(prev_c, curr_c) >= threshold or color_dist(curr_c, next_c) >= threshold:
            stops.append(fmt(curr_c, i))

    stops.append(fmt(pixels[-1], len(pixels) - 1))

    # Deduplicate identical adjacent lines
    clean = [stops[0]]
    for s in stops[1:]:
        if s != clean[-1]:
            clean.append(s)

    print("linear-gradient(180deg,")
    print(",\n".join(clean))
    print(")")

if __name__ == "__main__":
    thresh = int(sys.argv[2]) if len(sys.argv) > 2 else 6
    png_to_exact_gradient(sys.argv[1], thresh)