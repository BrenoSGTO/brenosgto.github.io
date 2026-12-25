"""Gera as versões WebP das fotos usadas no site (só tamanho e compressão).

Uso (na raiz do repositório, com o Pillow instalado):
    py tools/otimizar_imagens.py

Os originais em assets/images não são alterados. As cópias vão para
assets/images/otimizadas/<nome>-<largura>.webp.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ORIGEM = Path(__file__).resolve().parent.parent / "assets" / "images"
DESTINO = ORIGEM / "otimizadas"
QUALIDADE = 82

# padrão de nome -> larguras geradas (nunca maiores que o original)
LARGURAS = {
    "hero.jpg": (400, 768),
    "venue-panoramic.jpg": (640, 1100, 1600),
    "moodboard-sunset.jpg": (480, 740),
    "gift-*.jpg": (192, 288),
    "look-*.jpg": (320, 640, 896),
}
SEM_USO = {"look-convidado-2-tenis-branco.jpg"}  # cópia idêntica de look-02


def reduzir(img, largura):
    if largura >= img.width:
        return img
    return img.resize((largura, round(img.height * largura / img.width)), Image.LANCZOS)


def gerar(tarefa):
    caminho, larguras = tarefa
    with Image.open(caminho) as img:
        img.load()
        extras = {"icc_profile": img.info["icc_profile"]} if img.info.get("icc_profile") else {}
        for largura in larguras:
            reduzir(img, largura).save(
                DESTINO / f"{caminho.stem}-{largura}.webp", quality=QUALIDADE, method=5, **extras)
        if caminho.name == "hero.jpg":
            # Prévia do link no WhatsApp: JPEG, porque nem todo app de mensagem lê WebP.
            reduzir(img, 600).save(
                DESTINO / "hero-social.jpg", quality=82, optimize=True, progressive=True, **extras)


def main():
    DESTINO.mkdir(exist_ok=True)
    tarefas = [(c, larguras) for padrao, larguras in LARGURAS.items()
               for c in sorted(ORIGEM.glob(padrao)) if c.name not in SEM_USO]
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(gerar, tarefas))
    total = sum(f.stat().st_size for f in DESTINO.iterdir())
    print(f"{len(tarefas)} fotos, {total / 1e6:.1f} MB em {DESTINO}")


if __name__ == "__main__":
    main()
