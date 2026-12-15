// Un vídeo congelado: su segundero no se mueve en 15 segundos (v126.1).
import { describe, it, expect } from "vitest";
import { crearVigiaDeVideo, TOPE_PARADO } from "./videoParado";

const de = (src = "blob:a") => ({ currentTime: 0, ended: false, getAttribute: () => src });

describe("un vídeo que se queda congelado", () => {
  const repasos = (repasar, n, datos) => Array.from({ length: n }, () => repasar(datos())).filter(Boolean).length;

  it("quieto 15 repasos seguidos: perdido, y se dice una sola vez", () => {
    const el = de();
    const repasar = crearVigiaDeVideo();
    expect(repasos(repasar, TOPE_PARADO, () => ({ el }))).toBe(0);
    expect(repasar({ el })).toBe(true);
    expect(repasar({ el })).toBe(false);
  });

  it("en marcha, en pausa, detrás de otra ventana o terminado, no", () => {
    const el = de();
    expect(repasos(crearVigiaDeVideo(), 60, () => ({ el: Object.assign(el, { currentTime: el.currentTime + 1 }) }))).toBe(0);
    expect(repasos(crearVigiaDeVideo(), 60, () => ({ el, quieto: true }))).toBe(0);
    expect(repasos(crearVigiaDeVideo(), 60, () => ({ el: Object.assign(el, { ended: true }) }))).toBe(0);
    expect(repasos(crearVigiaDeVideo(), 60, () => ({ el: null }))).toBe(0);
  });

  it("una pausa, o un tirón, y la cuenta empieza de cero; otro vídeo, también", () => {
    const el = de();
    const otro = de("blob:b");
    const repasar = crearVigiaDeVideo();
    repasos(repasar, 14, () => ({ el }));
    expect(repasar({ el, quieto: true })).toBe(false);
    expect(repasos(repasar, 14, () => ({ el }))).toBe(0);
    expect(repasos(repasar, 15, () => ({ el: otro }))).toBe(0);
  });
});
