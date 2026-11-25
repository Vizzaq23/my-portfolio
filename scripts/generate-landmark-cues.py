"""Rebuild the castle map's pixel flipbooks and their synchronized mono Foley."""
import math
import random
import struct
import wave
import zlib
from pathlib import Path

WORLD = Path(__file__).resolve().parents[1] / "public/worlds"
SIZE, FRAMES, FPS = 40, 16, 14
INK, CREAM, GOLD, CORAL = "263048", "fff2cf", "f9bc51", "e67b61"
TEAL, BLUE, GREEN, VIOLET = "86dcce", "476e94", "9bd480", "bf92d5"


class Tile:
    def __init__(self):
        self.data = bytearray(SIZE * SIZE * 4)

    def rect(self, x, y, w, h, color):
        x, y = round(x), round(y)
        pixel = bytes.fromhex(color + "ff")
        for row in range(max(y, 0), min(y + h, SIZE)):
            for col in range(max(x, 0), min(x + w, SIZE)):
                i = 4 * (row * SIZE + col)
                self.data[i:i + 4] = pixel

    def line(self, x, y, end_x, end_y, color):
        steps = max(1, abs(end_x-x), abs(end_y-y))
        for i in range(steps + 1):
            self.rect(x + (end_x-x)*i/steps, y + (end_y-y)*i/steps, 1, 1, color)

    def star(self, x, y, color):
        self.rect(x-2, y, 5, 1, color)
        self.rect(x, y-2, 1, 5, color)
        self.rect(x, y, 1, 1, CREAM)


def lavender(t, f):
    # A struck token catches the light; loose lavender florets drift past it.
    y = 14 - round(4 * math.sin(f * math.pi / 15))
    t.rect(12,y,15,16,INK); t.rect(10,y+3,19,10,INK)
    t.rect(13,y+1,13,14,VIOLET); t.rect(11,y+4,17,8,VIOLET)
    t.line(16,y+12,22,y+4,"54694e")
    for i in range(3):
        t.rect(16+i*2,y+7-i*2,3,2,CREAM)
    for i in range(4):
        age=(f+i*4)%16
        t.rect(8+i*7+round(2*math.sin(age*.45)),22-age,2,2,VIOLET)
    if 6 <= f <= 9: t.star(25,y+2,GOLD)


def arcade(t, f):
    # Coin insert, then a miniature two-player rally on the CRT.
    t.rect(6,10,28,21,INK); t.rect(8,12,24,15,"305666")
    t.rect(9,14+f%6,2,6,TEAL); t.rect(29,18-f%5,2,6,CORAL)
    t.rect(12+abs((f*3)%32-16),16+round(4*math.sin(f*.62)),2,2,CREAM)
    t.rect(9,28,8,1,BLUE)
    if f < 6: t.rect(17,1+f*2,4,5,GOLD)
    else: t.rect(23,28,3,1,GOLD); t.rect(28,28,2,1,CORAL)


def sunny(t, f):
    # A signal packet runs from the HQ relay to two crew terminals.
    for x,y in [(6,24),(18,7),(30,24)]:
        t.rect(x-3,y-2,9,8,INK); t.rect(x-1,y,5,3,TEAL); t.rect(x,y+6,3,1,GOLD)
    t.line(9,21,18,14,BLUE); t.line(23,14,32,21,BLUE)
    u=(f%8)/7
    t.star(round(18-9*u if f<8 else 23+9*u),round(14+7*u),GOLD)


def balancer(t, f):
    t.rect(4,8,32,24,INK)
    bars=[15-round(6*f/15),4+round(5*f/15),11-round(2*f/15)]
    for i,h in enumerate(bars):
        x=9+i*8
        t.rect(x,27-h,4,h,[CORAL,TEAL,GOLD][i]); t.rect(x,26-h,4,1,CREAM)
    for x in range(7,34,4): t.rect(x,17,2,1,CREAM)
    if f>11: t.line(26,9,28,11,GREEN); t.line(28,11,32,7,GREEN)


def coach(t, f):
    # A brass compass swings onto its heading and flashes north.
    t.rect(10,9,20,22,INK); t.rect(8,12,24,16,INK)
    t.rect(11,11,18,18,GOLD); t.rect(13,13,14,14,BLUE)
    angle=math.sin(f*.62)*math.exp(-f*.18)*1.8-.55
    dx,dy=round(7*math.sin(angle)),round(7*math.cos(angle))
    t.line(20,20,20+dx,20-dy,CORAL); t.line(20,20,20-dx,20+dy,CREAM)
    t.rect(19,19,3,3,GOLD)
    if f>=11: t.star(17,8,CREAM)


def trainer(t, f):
    x=10+min(f,8)*2
    y=17+round(4*math.sin(min(f,8)*.5))
    t.rect(x-3,y-3,7,7,INK); t.rect(x-2,y-2,5,5,CORAL)
    gap=max(5,12-f)
    for sx in [-1,1]:
        for sy in [-1,1]:
            a,b=x+sx*gap,y+sy*gap
            t.line(a,b,a-sx*3,b,TEAL); t.line(a,b,a,b-sy*3,TEAL)
    if f>=10: t.star(x,y,CREAM)


def pinball(t, f):
    t.rect(7,6,26,28,INK); t.rect(9,8,22,24,"41475e")
    path=[(12,29),(16,24),(21,18),(26,12),(23,15),(19,18),(14,14),(12,12),
          (15,16),(19,19),(23,22),(27,19),(24,23),(22,26),(20,28),(19,30)]
    for x,y,hit in [(26,12,3),(12,12,7),(27,19,11)]:
        t.rect(x-2,y-2,5,5,GOLD if hit<=f<hit+2 else CORAL)
        if f==hit: t.star(x,y,CREAM)
    t.line(10,26,16,29 if f<12 else 24,TEAL)
    t.line(28,26,22,29 if f<12 else 24,TEAL)
    x,y=path[f]; t.rect(x-1,y-1,3,3,CREAM); t.rect(x,y+1,2,1,BLUE)


def trading(t, f):
    t.rect(3,8,34,24,INK); t.rect(5,27,29,1,BLUE)
    for i,(y,h,col) in enumerate([(19,5,GREEN),(17,4,GREEN),(18,6,CORAL),(14,8,GREEN),(11,5,GREEN)]):
        if f < i*2: break
        x=7+i*5
        t.line(x+1,y-2,x+1,y+h+2,CREAM); t.rect(x,y,3,h,col)
    if f>10: t.star(32,10,GOLD)


def shelf(t, f):
    for i,col in enumerate([TEAL,CORAL,BLUE]):
        spread=min(f,7)
        x=14+(i-1)*spread; y=11+(i!=1)*3
        t.rect(x,y,12,17,INK); t.rect(x+1,y+1,10,15,GOLD)
        t.rect(x+2,y+3,8,8,col); t.rect(x+3,y+13,6,1,INK)
        t.rect(x+5,y+5,3,3,CREAM)
    if f>=8: t.star(13+f-8,13+(f-8)//2,CREAM)


SCENES = [lavender, arcade, sunny, balancer, coach, trainer, pinball, trading, shelf]


def write_atlas():
    rows = []
    for scene in SCENES:
        tiles = []
        for frame in range(FRAMES):
            tile = Tile(); scene(tile, frame); tiles.append(tile.data)
        for y in range(SIZE):
            rows.append(b'\0' + b''.join(tile[y*SIZE*4:(y+1)*SIZE*4] for tile in tiles))
    def chunk(kind, data):
        return struct.pack('>I',len(data)) + kind + data + struct.pack('>I',zlib.crc32(kind+data))
    header=struct.pack('>IIBBBBB',SIZE*FRAMES,SIZE*len(SCENES),8,6,0,0,0)
    (WORLD/'landmark-cues.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)+chunk(b'IDAT',zlib.compress(b''.join(rows),9))+chunk(b'IEND',b''))


# Onsets use the flipbook frame numbers. Each voice has its own transient and decay.
SCORES = {
    'lavender': [(0,'tap',290),(3,'bell',790),(7,'bell',1184),(10,'air',920)],
    'arcade': [(0,'bell',1160),(4,'tap',260),(6,'chip',494),(10,'chip',659),(14,'chip',880)],
    'sunny-hq': [(0,'hum',262),(3,'signal',523),(7,'signal',784),(10,'hum',392),(14,'signal',988)],
    'game-balancer': [(0,'tap',260),(3,'click',560),(6,'click',490),(9,'click',530),(12,'bell',660)],
    'tcg-coach': [(0,'air',275),(3,'creak',198),(7,'creak',220),(11,'bell',698)],
    'adaptive-shooter': [(0,'signal',360),(4,'signal',450),(8,'signal',640),(10,'tap',190),(12,'chip',960)],
    'pinball': [(0,'spring',170),(3,'bell',925),(7,'bell',1244),(11,'bell',1046),(13,'tap',130)],
    'trading-agent': [(0,'click',345),(2,'chip',440),(4,'chip',370),(6,'chip',554),(8,'chip',698),(12,'bell',880)],
    'tcg-shelf': [(0,'paper',160),(3,'paper',200),(6,'paper',245),(9,'bell',1046),(12,'bell',1568)]
}


def voice(kind, pitch, t, noise):
    phase=math.tau*pitch*t
    if kind=='bell': return math.exp(-11*t)*(math.sin(phase)+.35*math.sin(2.72*phase))
    if kind=='paper': return math.exp(-24*t)*(noise*2+.18*math.sin(phase))
    if kind=='air': return math.exp(-6*t)*math.sin(min(t/.2,1)*math.pi/2)*noise
    if kind=='tap': return math.exp(-36*t)*(math.sin(phase/(1+4*t))+.6*noise)
    if kind=='click': return math.exp(-55*t)*(noise+math.sin(phase))
    if kind=='spring': return math.exp(-14*t)*math.sin(phase*(1+2*t)+2*math.sin(t*54))
    if kind=='creak': return math.exp(-18*t)*math.sin(phase+.9*math.sin(phase*.48))
    if kind=='hum': return math.exp(-7*t)*(.6*math.sin(phase)+.24*math.sin(phase*1.51))
    if kind=='signal': return math.exp(-18*t)*math.sin(phase*(1+.6*t))
    return math.exp(-16*t)*(math.sin(phase)+.3*math.sin(phase*3))


def write_audio():
    folder=WORLD/'level-sounds'; folder.mkdir(exist_ok=True)
    rate=22050
    for name,notes in SCORES.items():
        samples=bytearray(); rng=random.Random(name)
        for i in range(int(rate*(notes[-1][0]/FPS+.42))):
            value=0
            for frame,kind,pitch in notes:
                t=i/rate-frame/FPS
                if 0<=t<.42:
                    envelope=min(1,t/.003,(.42-t)/.025)
                    value+=envelope*voice(kind,pitch,t,rng.uniform(-1,1))
            samples.extend(struct.pack('<h',round(18500*math.tanh(value))))
        with wave.open(str(folder/(name+'.wav')),'wb') as out:
            out.setparams((1,2,rate,0,'NONE','uncompressed')); out.writeframes(samples)


if __name__ == '__main__':
    write_atlas()
    write_audio()
