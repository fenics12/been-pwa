import zlib, struct, math, sys
def png(n):
    rows = []
    bg, g, line = (11,29,46), (46,204,154), (11,29,46)
    c = n/2; R = n*0.36
    for y in range(n):
        row = bytearray([0])
        for x in range(n):
            dx, dy = x-c, y-c; d = math.hypot(dx, dy); col = bg
            if d <= R:
                col = g
                # meridian ellipse + parallels
                u = dx/R; v = dy/R
                if abs(abs(u) - 0.55*math.sqrt(max(0,1-v*v))) < 0.035*1.0 and abs(v)<1: col = line
                if abs(u) < 0.03: col = line
                if abs(v) < 0.03 or abs(abs(v)-0.5) < 0.03: col = line
            elif d <= R + n*0.012: col = g
            row += bytes(col)
        rows.append(bytes(row))
    raw = b''.join(rows)
    def ch(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t+d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b'')
for n in (180, 192, 512): open(f'icon-{n}.png', 'wb').write(png(n))
