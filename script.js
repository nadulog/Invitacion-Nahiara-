/* Datos de la fiesta. Lo que está vacío todavía falta: el botón avisa y el texto no se muestra. */
const DATOS = {
  inicio: "2027-01-29T22:00:00-03:00",
  lugar: "La Morocha New\nFiambalá, Catamarca",
  mapa: "https://maps.app.goo.gl/dc7hyPFKtYAmf8oTA?g_st=ic",
  dressCode: "Elegante",
  evitar: "Colores a evitar:\nplateado y azul noche",
  confirmarHasta: "Confirmá hasta el 15 de enero",
  playlist: "https://open.spotify.com/playlist/0XLpXDeTBJOqZjZrHZizOf",
};

const $ = (id) => document.getElementById(id);

/* ---------- Hilo y aguja ---------- */
const ANCHO = 1122;
const tira = document.querySelector(".tira");

function prepararHilo() {
  // Todos los tramos en un solo recorrido: cada punto sabe cuánto hilo se cosió hasta ahí.
  let cosido = 0;
  let anterior = null;
  const tramos = window.HILO.tramos.map((d) => {
    const puntos = d.slice(1).split("L").map((p) => p.split(" ").map(Number));
    if (anterior) cosido += Math.hypot(puntos[0][0] - anterior[0], puntos[0][1] - anterior[1]);
    const inicio = cosido;
    const largos = [0];
    for (let i = 1; i < puntos.length; i++) {
      largos.push(largos[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
    }
    const largo = largos[largos.length - 1];
    cosido += largo;
    anterior = puntos[puntos.length - 1];
    const ys = puntos.map((p) => p[1]);
    return { puntos, largos, largo, inicio, arriba: Math.min(...ys), abajo: Math.max(...ys), visto: 0 };
  });
  const total = cosido;

  // Encima de cada fondo (sin hilo) va un lienzo transparente: ahí se dibuja solo lo ya cosido.
  const lienzos = [...document.querySelectorAll("[data-pieza]")].map((pieza) => {
    const nombre = pieza.dataset.pieza;
    const [desde, hasta] = window.HILO.secciones[nombre];
    const canvas = document.createElement("canvas");
    canvas.className = "hilo";
    canvas.width = ANCHO;
    canvas.height = hasta - desde;
    canvas.setAttribute("aria-hidden", "true");
    pieza.querySelector("img").after(canvas);
    const lienzo = {
      desde,
      ctx: canvas.getContext("2d"),
      imagen: new Image(),
      lista: false,
      tramos: tramos.filter((t) => t.abajo > desde - 20 && t.arriba < hasta + 20),
      dibujado: "",
    };
    lienzo.imagen.onload = () => {
      lienzo.lista = true;
      dibujar(lienzo);
    };
    lienzo.imagen.src = `assets/hilo/${nombre}.webp?v=7`;
    return lienzo;
  });

  // Traza el recorrido hasta donde llegó la aguja y lo rellena con el dibujo del hilo.
  function dibujar(lienzo) {
    const { ctx, imagen, desde } = lienzo;
    if (!lienzo.lista) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.lineWidth = 32;
    ctx.lineJoin = "round";
    let hay = false;
    lienzo.tramos.forEach((tramo) => {
      if (!tramo.visto) return;
      hay = true;
      ctx.beginPath();
      ctx.moveTo(tramo.puntos[0][0], tramo.puntos[0][1] - desde);
      for (let i = 1; i < tramo.puntos.length && tramo.largos[i] < tramo.visto; i++) {
        ctx.lineTo(tramo.puntos[i][0], tramo.puntos[i][1] - desde);
      }
      const punta = puntoEn(tramo, tramo.visto);
      ctx.lineTo(punta[0], punta[1] - desde);
      ctx.stroke();
    });
    if (!hay) return;
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(imagen, 0, 0);
  }

  function mostrar(s) {
    tramos.forEach((tramo) => { tramo.visto = Math.max(0, Math.min(tramo.largo, s - tramo.inicio)); });
    lienzos.forEach((lienzo) => {
      // Solo se redibuja la sección donde el hilo cambió.
      const estado = lienzo.tramos.map((t) => {
        const y = t.visto ? puntoEn(t, t.visto)[1] - lienzo.desde : -1;
        if (!t.visto) return "0";
        return y < -300 ? "antes" : y > lienzo.ctx.canvas.height + 300 ? "listo" : t.visto.toFixed(1);
      }).join();
      if (estado === lienzo.dibujado) return;
      lienzo.dibujado = estado;
      dibujar(lienzo);
    });
  }

  // Para cada altura de la página, hasta dónde tiene que estar cosido el hilo.
  const alturas = [];
  let masBajo = -Infinity;
  tramos.forEach((tramo) => tramo.puntos.forEach((p, i) => {
    masBajo = Math.max(masBajo, p[1]);
    alturas.push([masBajo, tramo.inicio + tramo.largos[i]]);
  }));
  function largoHasta(y) {
    if (y < alturas[0][0]) return 0;
    let a = 0;
    let b = alturas.length - 1;
    if (y >= alturas[b][0]) return total;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (alturas[m][0] <= y) a = m;
      else b = m;
    }
    const alto = alturas[b][0] - alturas[a][0];
    return alturas[a][1] + (alto ? (y - alturas[a][0]) / alto : 0) * (alturas[b][1] - alturas[a][1]);
  }

  function puntoEn(tramo, s) {
    const l = Math.max(0, Math.min(tramo.largo, s));
    let a = 0;
    let b = tramo.largos.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (tramo.largos[m] <= l) a = m;
      else b = m;
    }
    const t = (l - tramo.largos[a]) / (tramo.largos[b] - tramo.largos[a] || 1);
    const [p, q] = [tramo.puntos[a], tramo.puntos[b]];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }

  return { tramos, total, largoHasta, puntoEn, mostrar };
}

function empezarACoser() {
  const { tramos, total, largoHasta, puntoEn, mostrar } = prepararHilo();

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    mostrar(total);
    return;
  }

  const aguja = document.createElement("img");
  aguja.src = "assets/aguja.webp";
  aguja.alt = "";
  aguja.className = "aguja visible";
  tira.append(aguja);

  const REPOSO = 132.4; // inclinación de la aguja en la portada
  let angulo = REPOSO;
  let s = 0;
  let antes = 0;
  let cuadro = 0;
  let escala = 1;

  function medir() { escala = tira.clientWidth / ANCHO; }

  function meta() {
    const alto = innerHeight;
    const resta = document.documentElement.scrollHeight - alto - scrollY;
    // En el último tramo la línea baja hasta el borde, así el hilo llega al corazón del final.
    const linea = 0.6 + 0.4 * Math.max(0, 1 - resta / alto);
    return largoHasta((scrollY + alto * linea) / escala);
  }

  function ubicarAguja(dt) {
    const tramo = tramos.find((t) => s >= t.inicio && s <= t.inicio + t.largo);
    aguja.classList.toggle("visible", Boolean(tramo) && s < total - 1);
    if (!tramo) return;
    const l = s - tramo.inicio;
    const [x, y] = puntoEn(tramo, l);
    let rumbo = REPOSO;
    if (s > 1) {
      const a = puntoEn(tramo, l - 25);
      const b = puntoEn(tramo, l + 45);
      rumbo = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    }
    const giro = ((rumbo - angulo + 540) % 360 + 360) % 360 - 180;
    angulo += giro * (1 - Math.exp(-dt / 130));
    // Sale de la portada en su tamaño dibujado y se achica para viajar.
    const tam = 1 - 0.45 * Math.min(1, s / 600);
    aguja.style.transform = `translate(${x * escala}px, ${y * escala}px) rotate(${angulo}deg) scale(${tam})`;
    return Math.abs(giro) > 0.3;
  }

  function paso(ahora) {
    const dt = Math.min(50, ahora - antes || 16);
    antes = ahora;
    const fin = meta();
    const vista = innerHeight / escala;
    // Si se saltó muy lejos (por ejemplo al recargar), retoma cerca de lo que se está viendo.
    if (Math.abs(fin - s) > vista * 3) s = fin - Math.sign(fin - s) * vista * 1.2;
    const falta = fin - s;
    const avance = Math.min(Math.abs(falta) * (1 - Math.exp(-dt / 260)), vista * 0.0022 * dt);
    s = Math.abs(falta) < 0.6 ? fin : s + Math.sign(falta) * avance;
    mostrar(s);
    const girando = ubicarAguja(dt);
    cuadro = s === fin && !girando ? 0 : requestAnimationFrame(paso);
  }

  function despertar() {
    if (cuadro) return;
    antes = performance.now();
    cuadro = requestAnimationFrame(paso);
  }

  medir();
  mostrar(0);
  ubicarAguja(0);
  // Un momento con la aguja quieta sobre la portada, y empieza a coser.
  setTimeout(() => {
    addEventListener("scroll", despertar, { passive: true });
    addEventListener("resize", () => { medir(); ubicarAguja(0); despertar(); });
    despertar();
  }, 700);
}

/* ---------- Entrada: con o sin música ---------- */
history.scrollRestoration = "manual";
const intro = document.querySelector(".intro");
const cargada = new Promise((listo) => {
  if (document.readyState === "complete") listo();
  else addEventListener("load", listo);
});
tira.inert = true;
$("boton-sonido").hidden = true;

intro.addEventListener("click", (e) => {
  const boton = e.target.closest("[data-musica]");
  if (!boton || intro.classList.contains("saliendo")) return;
  // La música arranca dentro del toque: así los celulares la permiten.
  if (boton.dataset.musica === "si") sonar();
  scrollTo(0, 0);
  intro.classList.add("saliendo");
  setTimeout(() => {
    intro.remove();
    document.body.classList.remove("con-intro");
    tira.inert = false;
    $("boton-sonido").hidden = false;
    cargada.then(empezarACoser);
  }, 1450);
});

/* ---------- Murciélagos: quietos en su lugar, solo mueven las alas ---------- */
window.MURCIELAGOS.forEach((m, i) => {
  const enIntro = m.pieza === "intro";
  const derecha = enIntro && m.x > ANCHO / 2;
  const donde = enIntro
    ? document.querySelector(derecha ? ".intro__hoja--der" : ".intro__hoja")
    : document.querySelector(`[data-pieza="${m.pieza}"]`);
  const ancho = enIntro ? ANCHO / 2 : ANCHO;
  const alto = enIntro ? 1995 : Number(donde.style.getPropertyValue("--alto"));
  const corrido = enIntro ? 0 : Number(donde.style.getPropertyValue("--o"));
  const bicho = document.createElement("span");
  bicho.className = "murcielago";
  bicho.setAttribute("aria-hidden", "true");
  bicho.style.cssText = `left:${(m.x - (derecha ? ancho : 0)) / ancho * 100}%;top:${(m.y + corrido) / alto * 100}%;`
    + `width:${m.an / ancho * 100}%;height:${m.al / alto * 100}%;--cx:${m.cx}%;--cy:${m.cy}%;`
    + `--ritmo:${[0.62, 0.78, 0.7, 0.86, 0.66][i % 5]}s;--espera:${-(i * 0.37) % 1.5}s`;
  bicho.innerHTML = "<i></i><i></i><i></i>";
  bicho.querySelectorAll("i").forEach((parte) => { parte.style.backgroundImage = `url(${m.src})`; });
  donde.append(bicho);
});

/* ---------- Cuenta regresiva ---------- */
function contar() {
  const seg = Math.max(0, Math.floor((new Date(DATOS.inicio) - Date.now()) / 1000));
  const dos = (n) => String(n).padStart(2, "0");
  $("dias").textContent = dos(Math.floor(seg / 86400));
  $("horas").textContent = dos(Math.floor(seg / 3600) % 24);
  $("minutos").textContent = dos(Math.floor(seg / 60) % 60);
  $("segundos").textContent = dos(seg % 60);
}
contar();
setInterval(contar, 1000);

/* ---------- Datos y botones ---------- */
let esperaAviso;
function avisar(texto) {
  const aviso = $("aviso");
  // Un <dialog> abierto tapa todo lo que está fuera de él.
  (document.querySelector("dialog[open]") || document.body).append(aviso);
  aviso.textContent = texto;
  aviso.classList.add("visible");
  clearTimeout(esperaAviso);
  esperaAviso = setTimeout(() => aviso.classList.remove("visible"), 2200);
}

function enlazar(boton, link, falta) {
  if (link) {
    Object.assign(boton, { href: link, target: "_blank", rel: "noreferrer" });
    return;
  }
  boton.addEventListener("click", (e) => { e.preventDefault(); avisar(falta); });
}

$("lugar").textContent = DATOS.lugar;
$("dress-code").textContent = DATOS.dressCode;
$("evitar").textContent = DATOS.evitar;
$("confirmar-hasta").textContent = DATOS.confirmarHasta;
enlazar($("boton-mapa"), DATOS.mapa, "Falta cargar la ubicación");
enlazar($("boton-cancion"), DATOS.playlist, "Falta cargar la playlist");

const modal = $("modal-regalo");
$("boton-regalo").addEventListener("click", () => modal.showModal());
modal.querySelector(".carta__cerrar").addEventListener("click", () => modal.close());
modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });

$("copiar-alias").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("alias").textContent);
  } catch {
    // Sin https el portapapeles no está disponible: se copia seleccionando el texto.
    getSelection().selectAllChildren($("alias"));
    document.execCommand("copy");
    getSelection().removeAllRanges();
  }
  avisar("Alias copiado");
});

/* ---------- Música de fondo ---------- */
const cancion = $("cancion");
const sonido = $("boton-sonido");
let sonabaAntes = false;

const sonar = () => cancion.play().catch(() => {});
const estado = () => {
  sonido.setAttribute("aria-pressed", String(!cancion.paused));
  sonido.setAttribute("aria-label", cancion.paused ? "Reproducir música" : "Pausar música");
};
cancion.addEventListener("play", estado);
cancion.addEventListener("pause", estado);
sonido.addEventListener("click", () => (cancion.paused ? sonar() : cancion.pause()));

// Al salir de la invitación (mapa, Spotify, otra app) se pausa, y sigue al volver.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    sonabaAntes = !cancion.paused;
    cancion.pause();
  } else if (sonabaAntes) sonar();
});

/* Los nombres llegan desde invitation-personalization.js: si son muchos, letra más chica. */
new MutationObserver(() => {
  const n = $("nombres-invitados").textContent.length;
  $("nombres-invitados").classList.toggle("medio", n > 22 && n <= 48);
  $("nombres-invitados").classList.toggle("largo", n > 48);
}).observe($("nombres-invitados"), { childList: true, characterData: true, subtree: true });
