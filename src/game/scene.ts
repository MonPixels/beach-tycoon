import { BUILDINGS, BuildingId, GameState } from './balance';
import { seatPosition } from './economy';

export class BeachScene {
  public selected: BuildingId = 'juice';
  private ctx: CanvasRenderingContext2D;
  private t = 0;
  constructor(private canvas: HTMLCanvasElement, _onSelect: (id: BuildingId) => void) {
    this.ctx = canvas.getContext('2d')!;
    new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio, 2);
      canvas.width = r.width * ratio; canvas.height = r.height * ratio;
    }).observe(canvas);
  }
  addSaleFloat(_x: number, _y: number, _amount: number): void {}
  addAngryFloat(_x: number, _y: number): void {}
  private box(x: number, y: number, w: number, h: number, fill: string, radius = 0): void {
    const c = this.ctx; c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, radius); c.fill();
  }
  private ellipse(x: number, y: number, rx: number, ry: number, fill: string): void {
    const c = this.ctx; c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
  }
  private text(text: string, x: number, y: number, size: number, color = '#213c37'): void {
    const c = this.ctx; c.font = `600 ${size}px 'Segoe UI', sans-serif`; c.textAlign = 'center'; c.fillStyle = color; c.fillText(text, x, y);
  }
  private person(x: number, y: number, color: string, server = false): void {
    this.ellipse(x, y + 12, 11, 4, '#183d372b');
    this.box(x - 6, y + 1, 4, 12, '#314440', 2); this.box(x + 2, y + 1, 4, 12, '#314440', 2);
    this.box(x - 9, y - 15, 18, 22, color, 6);
    if (server) this.box(x - 5, y - 10, 10, 15, '#fff7e6', 2);
    this.ellipse(x, y - 20, 7, 8, '#cc9671');
    this.ellipse(x, y - 25, 7, 4, server ? '#f9f5e8' : '#493a30');
  }
  private plate(x: number, y: number, item: number): void {
    this.ellipse(x, y, 12, 6, '#ffffff'); this.ellipse(x, y, 8, 4, '#e5d7b6');
    this.text(BUILDINGS.find(d => d.id === this.selected)!.menu[item].emoji, x, y - 2, 24);
  }
  render(state: GameState, dt: number): void {
    this.t += dt;
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height;
    c.setTransform(W / 900, 0, 0, H / 700, 0, 0);
    const d = BUILDINGS.find(d => d.id === this.selected)!, b = state.buildings[d.id];
    const sea = c.createLinearGradient(0, 0, 0, 260); sea.addColorStop(0, '#247e8f'); sea.addColorStop(1, '#7acfc6');
    this.box(0, 0, 900, 700, '#efdbad'); this.box(0, 0, 900, 225, sea as unknown as string);
    for (let i = 0; i < 12; i++) {
      c.strokeStyle = '#ffffff40'; c.lineWidth = i % 3 === 0 ? 4 : 1;
      c.beginPath();
      for (let x = 0; x <= 900; x += 10) { const y = 30 + i * 17 + Math.sin(x / 60 + this.t * 0.8 + i) * 4; if (!x) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }
    this.box(0, 218, 900, 10, '#fff5d880');
    for (let i = 0; i < 180; i++) this.ellipse((i * 137.7) % 900, 240 + (i * 53.9) % 460, 1, 0.7, '#b8a47755');
    this.box(75, 232, 750, 355, '#8a654426', 16);
    this.box(65, 222, 750, 355, '#cda878', 12);
    for (let y = 232; y < 577; y += 15) { this.box(65, y, 750, 1, '#b48e60'); }
    this.box(0, 600, 900, 56, '#b29166');
    for (let x = 0; x < 900; x += 32) this.box(x, 600, 1, 56, '#8f704c');
    this.text('BEACH WALK  /  ENTRANCE →', 450, 635, 13, '#fff7e8');
    // A single venue is shown close-up; every unlocked business keeps simulating.
    this.box(218, 197, 465, 83, '#5d4233', 5);
    for (let i = 0; i < 18; i++) this.box(227 + i * 25, 207, 16, 22, i % 3 === 0 ? '#497e69' : '#bb9165', 2);
    this.box(243, 224, 415, 5, '#332e28');
    this.box(238, 257, 425, 37, '#976b45', 3);
    this.box(227, 251, 448, 12, '#f2dfbb', 3);
    for (let i = 0; i < 16; i++) this.box(243 + i * 26, 269, 2, 23, '#724d35');
    this.box(208, 166, 12, 136, '#795238'); this.box(681, 166, 12, 136, '#795238');
    c.fillStyle = '#d3ab6c'; c.beginPath(); c.moveTo(188, 184); c.lineTo(247, 131); c.lineTo(651, 131); c.lineTo(711, 184); c.closePath(); c.fill();
    for (let x = 201; x < 701; x += 12) { c.strokeStyle = '#b68a50'; c.beginPath(); c.moveTo(x, 183); c.lineTo(450 + (x - 450) * 0.78, 135); c.stroke(); }
    this.box(306, 161, 287, 35, '#244c43', 4); this.text(d.name.toUpperCase(), 450, 184, 17, '#fff0cc');
    this.box(724, 241, 66, 62, '#244c43', 3); this.text('KITCHEN', 757, 264, 10, '#fff1ce'); this.text('ORDER • PREP', 757, 283, 8, '#d2e1ce');
    for (let i = 0; i < d.seats; i++) {
      const p = seatPosition(i), x = p.x * 900, y = p.y * 700;
      this.box(x - 19, y + 13, 38, 14, '#72533a', 5);
      this.ellipse(x + 4, y + 3, 35, 14, '#5c47342a');
      this.ellipse(x, y, 33, 17, '#a16e43'); this.ellipse(x, y - 4, 33, 17, '#eed6a8');
      this.ellipse(x, y - 4, 3, 3, '#46785b');
      this.text(String(i + 1).padStart(2, '0'), x, y + 4, 9, '#866442');
    }
    for (const x of [113, 787]) {
      this.box(x - 2, 300, 4, 95, '#795334');
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        c.fillStyle = i % 2 ? '#fbf0d6' : '#cc7250'; c.beginPath(); c.moveTo(x, 282);
        c.arc(x, 282, 48, angle, angle + Math.PI / 4); c.closePath(); c.fill();
      }
      this.ellipse(x, 282, 5, 5, '#87583e');
    }
    for (const x of [38, 853]) {
      this.box(x, 160, 10, 185, '#92714a', 4);
      for (let j = 0; j < 7; j++) {
        c.save(); c.translate(x + 5, 161); c.rotate((j - 3) * 0.62 + Math.sin(this.t) * 0.02);
        this.ellipse(0, -42, 11, 54, j % 2 ? '#4f7952' : '#35674c'); c.restore();
      }
    }
    if (b.unlocked) {
      for (const person of [...b.customers].sort((a, b) => a.y - b.y)) {
        const x = person.x * 900, y = person.y * 700;
        this.person(x, y + 24, person.color);
        if (['ordering', 'waiting'].includes(person.state)) {
          this.box(x - 55, y - 81, 110, 68, '#fffdf2', 24);
          this.ellipse(x - 12, y - 7, 6, 4, '#fffdf2');
          this.ellipse(x - 5, y + 1, 3, 3, '#fffdf2');
          this.text(d.menu[person.itemIdx].emoji, x, y - 46, 29);
          this.text(person.state === 'waiting' ? 'On its way!' : person.timer > 0 ? 'Preparing…' : 'Tap to serve', x, y - 25, 12);
          this.box(x - 24, y - 9, 48, 4, '#d7c5a3', 2);
          this.box(x - 24, y - 9, 48 * Math.max(0, person.patience / person.maxPatience), 4, person.patience > 7 ? '#397f64' : '#c35940', 2);
        }
        if (person.state === 'served') this.plate(x - 10, y - 8, person.itemIdx);
        if (person.cashOnCounter && person.timer > 0) {
          const p = seatPosition(person.seat); this.box(p.x * 900 - 14, p.y * 700 - 14, 28, 14, '#579468', 2);
          this.text('+$' + Math.round(person.cashOnCounter), p.x * 900, p.y * 700 - 24, 15, '#215e41');
        }
        if (person.state === 'leaving-mad') this.text('!', x, y - 12, 22, '#b94730');
      }
      for (const sv of b.servers) {
        const x = sv.x * 900, y = sv.y * 700;
        this.person(x, y, '#244c43', true);
        if (sv.carryItem !== null) this.plate(x + 15, y - 13, sv.carryItem);
      }
    }
    this.box(24, 24, 270, 64, '#fff9e9ed', 10);
    this.text(b.unlocked ? 'LIVE SERVICE  ·  LEVEL ' + b.level : 'YOUR NEXT CHAPTER', 159, 48, 12);
    this.text(b.unlocked ? `${b.queue}/${d.seats} guests  ·  Owner + ${b.staff} staff` : 'Open this venue from the menu', 159, 70, 13);
    this.text('ORDER  →  KITCHEN  →  TABLE  →  CASH', 450, 685, 13, '#68533c');
  }
}
