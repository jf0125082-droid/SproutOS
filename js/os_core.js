/* ============================================================
   SproutOS desktop layer — core
   state · i18n · virtual filesystem · wallpapers · cursors ·
   theme application · UI helpers · icons · window manager
   ============================================================ */
(function () {
'use strict';
const OS = window.OS = { v: '2.0' };
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
Object.assign(OS, { $, $$, esc, el });

/* ---------------- storage ---------------- */
const mem = {};
const LS = OS.LS = {
  get(k, d) { try { const v = localStorage.getItem('sprout.os.' + k); if (v == null) return k in mem ? mem[k] : d; return JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('sprout.os.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { delete mem[k]; try { localStorage.removeItem('sprout.os.' + k); } catch (e) { } }
};

/* ---------------- state ---------------- */
const ACCENTS = [
  ['#3F7D4E', 'Sprout'], ['#9A5A1A', 'Coffee'], ['#A8365E', 'Berry'], ['#2F62C8', 'Blue'], ['#7B3FA8', 'Purple'],
  ['#1F7A70', 'Teal'], ['#BC4630', 'Ember'], ['#1B6A9C', 'Ocean'], ['#8C6D0E', 'Gold'], ['#4A5568', 'Slate']
];
OS.ACCENTS = ACCENTS;
const DEF = { setup: false, lang: 'en', theme: 'light', accent: ACCENTS[0][0], xmas: false, wall: 'live', cursor: 'system', cursorSize: 'm', cursorImg: null, h24: false, tz: 'auto', installed: [], pins: ['files', 'browser', 'games', 'code', 'terminal', 'settings'], prefs: { icons: 56, tbIcons: 32, glass: true, round: true, tbTop: false, contrast: false, bold: false, motion: true, autolock: 0, webInside: true, adblock: false, shieldClear: false }, user: { name: '', color: ACCENTS[0][0], icon: null, photo: null, pw: null } };
const saved = LS.get('state', {}) || {};
OS.S = Object.assign({}, DEF, saved);
OS.S.user = Object.assign({}, DEF.user, saved.user || {});
OS.S.installed = Array.isArray(OS.S.installed) ? OS.S.installed : [];
OS.S.prefs = Object.assign({}, DEF.prefs, saved.prefs || {});
OS.S.pins = Array.isArray(saved.pins) ? saved.pins : DEF.pins.slice();
{ const WM_ = { latte: 'sunbeam', mocha: 'blossom', matcha: 'meadow' }, CM_ = { roast: 'bark', cream: 'petal', accent: 'sprout', dot: 'seed' }; if (WM_[OS.S.wall]) OS.S.wall = WM_[OS.S.wall]; if (CM_[OS.S.cursor]) OS.S.cursor = CM_[OS.S.cursor]; }
OS.save = () => { if (!LS.set('state', OS.S)) OS.toast && OS.toast('Storage is full — changes may not persist'); };

/* ---------------- i18n ---------------- */
OS.LANGS = [['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['pt', 'Português']];
const L = {
  en: {
    next: 'Next', back: 'Back', finish: 'Get started',
    langT: 'Choose your language', langS: 'Pick the language SproutOS uses. You can run setup again later to change it.',
    themeT: 'Choose a theme', themeS: 'Light is bright and warm. Dark is easier on the eyes at night.', light: 'Light', dark: 'Dark',
    yoursT: 'Make it yours', yoursS: 'Pick an accent color and your decorations.',
    xmasT: 'Christmas decorations', xmasD: 'Snow, taskbar lights, an ornament cursor and a festive logo. Change it later in Settings.', accent: 'Accent color',
    wallT: 'Choose a wallpaper', wallS: 'Pick a picture, or an animated scene that lives behind your windows.', walls: 'Wallpapers', liveWalls: 'Animated wallpapers',
    curT: 'Choose your cursor', curS: 'Pick a pointer and a size, then move your mouse to try it.', own: 'Your own cursor', chooseImg: 'Choose image', clear: 'Clear', size: 'Size',
    timeT: 'Time and date', timeS: 'Choose how the clock looks and which time zone it follows.', h12: '12-hour', h24: '24-hour', tz: 'Time zone', auto: 'Automatic',
    accT: 'Create your account', accS: 'This account lives only on this device.', yname: 'Your name', avColor: 'Avatar color', pic: 'Profile picture',
    upload: 'Upload photo', take: 'Take photo', optional: 'Optional. Your picture stays on this device.', signin: 'Sign-in', usePw: 'Use a password', noPw: 'No password',
    pw: 'Password', pw2: 'Confirm password', curPw: 'Current password', save: 'Save changes',
    pwNote: 'The password is stored on this device only. If you forget it, the only way back in is to reset SproutOS.',
    allT: "You're all set", allS: 'Your desktop is ready.', welcome: 'Welcome', unlock: 'Unlock', wrongPw: 'Wrong password',
    needName: 'Please enter a name.', pwShort: 'Use at least 4 characters.', pwMismatch: "Passwords don't match.", saved: 'Saved',
    lock: 'Lock', shutdown: 'Shut down', startMenu: 'Start', searchApps: 'Search apps…', poweron: 'Power on', allApps: 'All apps', noApps: 'No apps found',
    files: 'Files', browser: 'Browser', code: 'Sprout Code', terminal: 'Sprout Terminal', games: 'Games', store: 'Sprout Store', settings: 'Settings',
    calculator: 'Calculator', notes: 'Notes', paint: 'Paint', clock: 'Clock',
    appearance: 'Appearance', cursor: 'Cursor', account: 'Account', language: 'Language', system: 'System', theme: 'Theme',
    runSetup: 'Run setup again', reset: 'Reset SproutOS', resetD: 'Erases your account, files and settings on this device.', openSettings: 'Open settings', wallpaper: 'Wallpaper',
    changeWall: 'Change wallpaper', refresh: 'Refresh',
    usePin: 'Use a PIN', usePattern: 'Use a pattern', patDesc: 'Connect dots on a 3 by 3 grid', pin: 'PIN', pin2: 'Confirm PIN', pinShort: 'Use 4 to 8 digits.', pinMismatch: "PINs don't match.",
    patDraw: 'Draw your pattern (at least 4 dots)', patConfirm: 'Draw it again to confirm', patShort: 'Connect at least 4 dots.', patMismatch: "Patterns didn't match. Try again.", patNeed: 'Draw the pattern twice to set it.',
    personalization: 'Personalization', accounts: 'Accounts', display: 'Display', sound: 'Sound', network: 'Network and internet', privacy: 'Privacy and security', apps: 'Apps', timelang: 'Time and language', accessibility: 'Accessibility', about: 'About'
  },
  es: {
    next: 'Siguiente', back: 'Atrás', finish: 'Comenzar',
    langT: 'Elige tu idioma', langS: 'Elige el idioma que usa SproutOS. Puedes volver a ejecutar la configuración para cambiarlo.',
    themeT: 'Elige un tema', themeS: 'Claro es luminoso y cálido. Oscuro cansa menos la vista de noche.', light: 'Claro', dark: 'Oscuro',
    yoursT: 'Hazlo tuyo', yoursS: 'Elige un color de acento y tus decoraciones.',
    xmasT: 'Decoraciones navideñas', xmasD: 'Nieve, luces en la barra, un cursor de adorno y un logo festivo. Cámbialo luego en Ajustes.', accent: 'Color de acento',
    wallT: 'Elige un fondo', wallS: 'Elige una imagen o una escena animada detrás de tus ventanas.', walls: 'Fondos', liveWalls: 'Fondos animados',
    curT: 'Elige tu cursor', curS: 'Elige un puntero y un tamaño y mueve el ratón para probarlo.', own: 'Tu propio cursor', chooseImg: 'Elegir imagen', clear: 'Quitar', size: 'Tamaño',
    timeT: 'Hora y fecha', timeS: 'Elige el formato del reloj y la zona horaria.', h12: '12 horas', h24: '24 horas', tz: 'Zona horaria', auto: 'Automática',
    accT: 'Crea tu cuenta', accS: 'Esta cuenta solo existe en este dispositivo.', yname: 'Tu nombre', avColor: 'Color del avatar', pic: 'Foto de perfil',
    upload: 'Subir foto', take: 'Tomar foto', optional: 'Opcional. Tu foto se queda en este dispositivo.', signin: 'Inicio de sesión', usePw: 'Usar contraseña', noPw: 'Sin contraseña',
    pw: 'Contraseña', pw2: 'Confirmar contraseña', curPw: 'Contraseña actual', save: 'Guardar cambios',
    pwNote: 'La contraseña se guarda solo en este dispositivo. Si la olvidas, la única forma de volver a entrar es restablecer SproutOS.',
    allT: 'Todo listo', allS: 'Tu escritorio está listo.', welcome: 'Bienvenido', unlock: 'Desbloquear', wrongPw: 'Contraseña incorrecta',
    needName: 'Escribe un nombre.', pwShort: 'Usa al menos 4 caracteres.', pwMismatch: 'Las contraseñas no coinciden.', saved: 'Guardado',
    lock: 'Bloquear', shutdown: 'Apagar', startMenu: 'Inicio', searchApps: 'Buscar apps…', poweron: 'Encender', allApps: 'Todas las apps', noApps: 'Sin resultados',
    files: 'Archivos', browser: 'Navegador', games: 'Juegos', settings: 'Ajustes', calculator: 'Calculadora', notes: 'Notas', paint: 'Pintura', clock: 'Reloj',
    appearance: 'Apariencia', cursor: 'Cursor', account: 'Cuenta', language: 'Idioma', system: 'Sistema', theme: 'Tema',
    runSetup: 'Repetir configuración', reset: 'Restablecer SproutOS', resetD: 'Borra tu cuenta, archivos y ajustes en este dispositivo.', openSettings: 'Abrir ajustes', wallpaper: 'Fondo',
    changeWall: 'Cambiar fondo', refresh: 'Actualizar'
  },
  fr: {
    next: 'Suivant', back: 'Retour', finish: 'Commencer',
    langT: 'Choisissez votre langue', langS: 'Choisissez la langue de SproutOS. Vous pourrez relancer la configuration pour la changer.',
    themeT: 'Choisissez un thème', themeS: 'Clair est lumineux et chaleureux. Sombre repose les yeux la nuit.', light: 'Clair', dark: 'Sombre',
    yoursT: 'Personnalisez', yoursS: "Choisissez une couleur d'accent et vos décorations.",
    xmasT: 'Décorations de Noël', xmasD: 'Neige, guirlandes, curseur en forme de boule et logo festif. Modifiable dans les Réglages.', accent: "Couleur d'accent",
    wallT: "Choisissez un fond d'écran", wallS: 'Choisissez une image ou une scène animée derrière vos fenêtres.', walls: "Fonds d'écran", liveWalls: 'Fonds animés',
    curT: 'Choisissez votre curseur', curS: "Choisissez un pointeur et une taille, puis bougez la souris pour l'essayer.", own: 'Votre propre curseur', chooseImg: 'Choisir une image', clear: 'Effacer', size: 'Taille',
    timeT: 'Heure et date', timeS: "Choisissez le format de l'horloge et le fuseau horaire.", h12: '12 heures', h24: '24 heures', tz: 'Fuseau horaire', auto: 'Automatique',
    accT: 'Créez votre compte', accS: 'Ce compte reste sur cet appareil.', yname: 'Votre nom', avColor: "Couleur de l'avatar", pic: 'Photo de profil',
    upload: 'Importer une photo', take: 'Prendre une photo', optional: 'Facultatif. Votre photo reste sur cet appareil.', signin: 'Connexion', usePw: 'Utiliser un mot de passe', noPw: 'Sans mot de passe',
    pw: 'Mot de passe', pw2: 'Confirmer le mot de passe', curPw: 'Mot de passe actuel', save: 'Enregistrer',
    pwNote: "Le mot de passe reste sur cet appareil. En cas d'oubli, il faut réinitialiser SproutOS.",
    allT: 'Tout est prêt', allS: 'Votre bureau est prêt.', welcome: 'Bienvenue', unlock: 'Déverrouiller', wrongPw: 'Mot de passe incorrect',
    needName: 'Entrez un nom.', pwShort: 'Au moins 4 caractères.', pwMismatch: 'Les mots de passe ne correspondent pas.', saved: 'Enregistré',
    lock: 'Verrouiller', shutdown: 'Éteindre', startMenu: 'Démarrer', searchApps: 'Rechercher…', poweron: 'Allumer', allApps: 'Toutes les apps', noApps: 'Aucun résultat',
    files: 'Fichiers', browser: 'Navigateur', games: 'Jeux', settings: 'Réglages', calculator: 'Calculatrice', notes: 'Notes', paint: 'Dessin', clock: 'Horloge',
    appearance: 'Apparence', cursor: 'Curseur', account: 'Compte', language: 'Langue', system: 'Système', theme: 'Thème',
    runSetup: 'Relancer la configuration', reset: 'Réinitialiser SproutOS', resetD: 'Efface votre compte, vos fichiers et réglages sur cet appareil.', openSettings: 'Ouvrir les réglages', wallpaper: "Fond d'écran",
    changeWall: 'Changer le fond', refresh: 'Actualiser'
  },
  de: {
    next: 'Weiter', back: 'Zurück', finish: "Los geht's",
    langT: 'Sprache wählen', langS: 'Wähle die Sprache von SproutOS. Du kannst das Setup später erneut starten, um sie zu ändern.',
    themeT: 'Design wählen', themeS: 'Hell ist freundlich und warm. Dunkel schont nachts die Augen.', light: 'Hell', dark: 'Dunkel',
    yoursT: 'Mach es zu deinem', yoursS: 'Wähle eine Akzentfarbe und Dekorationen.',
    xmasT: 'Weihnachtsdekoration', xmasD: 'Schnee, Lichterkette, Kugel-Cursor und festliches Logo. Später in den Einstellungen änderbar.', accent: 'Akzentfarbe',
    wallT: 'Hintergrund wählen', wallS: 'Wähle ein Bild oder eine animierte Szene hinter deinen Fenstern.', walls: 'Hintergründe', liveWalls: 'Animierte Hintergründe',
    curT: 'Cursor wählen', curS: 'Wähle Zeiger und Größe und bewege die Maus zum Testen.', own: 'Eigener Cursor', chooseImg: 'Bild wählen', clear: 'Entfernen', size: 'Größe',
    timeT: 'Zeit und Datum', timeS: 'Wähle Uhrformat und Zeitzone.', h12: '12 Std.', h24: '24 Std.', tz: 'Zeitzone', auto: 'Automatisch',
    accT: 'Konto erstellen', accS: 'Dieses Konto existiert nur auf diesem Gerät.', yname: 'Dein Name', avColor: 'Avatarfarbe', pic: 'Profilbild',
    upload: 'Foto hochladen', take: 'Foto aufnehmen', optional: 'Optional. Dein Bild bleibt auf diesem Gerät.', signin: 'Anmeldung', usePw: 'Passwort verwenden', noPw: 'Kein Passwort',
    pw: 'Passwort', pw2: 'Passwort bestätigen', curPw: 'Aktuelles Passwort', save: 'Speichern',
    pwNote: 'Das Passwort wird nur auf diesem Gerät gespeichert. Wenn du es vergisst, hilft nur ein Zurücksetzen von SproutOS.',
    allT: 'Alles bereit', allS: 'Dein Desktop ist bereit.', welcome: 'Willkommen', unlock: 'Entsperren', wrongPw: 'Falsches Passwort',
    needName: 'Bitte gib einen Namen ein.', pwShort: 'Mindestens 4 Zeichen.', pwMismatch: 'Passwörter stimmen nicht überein.', saved: 'Gespeichert',
    lock: 'Sperren', shutdown: 'Herunterfahren', startMenu: 'Start', searchApps: 'Apps suchen…', poweron: 'Einschalten', allApps: 'Alle Apps', noApps: 'Nichts gefunden',
    files: 'Dateien', browser: 'Browser', games: 'Spiele', settings: 'Einstellungen', calculator: 'Rechner', notes: 'Notizen', paint: 'Malen', clock: 'Uhr',
    appearance: 'Darstellung', cursor: 'Cursor', account: 'Konto', language: 'Sprache', system: 'System', theme: 'Design',
    runSetup: 'Setup erneut starten', reset: 'SproutOS zurücksetzen', resetD: 'Löscht Konto, Dateien und Einstellungen auf diesem Gerät.', openSettings: 'Einstellungen öffnen', wallpaper: 'Hintergrund',
    changeWall: 'Hintergrund ändern', refresh: 'Aktualisieren'
  },
  pt: {
    next: 'Avançar', back: 'Voltar', finish: 'Começar',
    langT: 'Escolha seu idioma', langS: 'Escolha o idioma do SproutOS. Você pode executar a configuração de novo para mudá-lo.',
    themeT: 'Escolha um tema', themeS: 'Claro é luminoso e acolhedor. Escuro cansa menos a vista à noite.', light: 'Claro', dark: 'Escuro',
    yoursT: 'Deixe com a sua cara', yoursS: 'Escolha uma cor de destaque e suas decorações.',
    xmasT: 'Decorações de Natal', xmasD: 'Neve, luzes na barra, cursor de enfeite e logo festivo. Mude depois em Ajustes.', accent: 'Cor de destaque',
    wallT: 'Escolha um papel de parede', wallS: 'Escolha uma imagem ou cena animada atrás das janelas.', walls: 'Papéis de parede', liveWalls: 'Papéis animados',
    curT: 'Escolha seu cursor', curS: 'Escolha um ponteiro e um tamanho e mova o mouse para testar.', own: 'Seu próprio cursor', chooseImg: 'Escolher imagem', clear: 'Limpar', size: 'Tamanho',
    timeT: 'Hora e data', timeS: 'Escolha o formato do relógio e o fuso horário.', h12: '12 horas', h24: '24 horas', tz: 'Fuso horário', auto: 'Automático',
    accT: 'Crie sua conta', accS: 'Esta conta existe só neste dispositivo.', yname: 'Seu nome', avColor: 'Cor do avatar', pic: 'Foto de perfil',
    upload: 'Enviar foto', take: 'Tirar foto', optional: 'Opcional. Sua foto fica neste dispositivo.', signin: 'Entrada', usePw: 'Usar senha', noPw: 'Sem senha',
    pw: 'Senha', pw2: 'Confirmar senha', curPw: 'Senha atual', save: 'Salvar',
    pwNote: 'A senha fica só neste dispositivo. Se você a esquecer, a única saída é redefinir o SproutOS.',
    allT: 'Tudo pronto', allS: 'Sua área de trabalho está pronta.', welcome: 'Bem-vindo', unlock: 'Desbloquear', wrongPw: 'Senha incorreta',
    needName: 'Digite um nome.', pwShort: 'Use pelo menos 4 caracteres.', pwMismatch: 'As senhas não coincidem.', saved: 'Salvo',
    lock: 'Bloquear', shutdown: 'Desligar', startMenu: 'Iniciar', searchApps: 'Buscar apps…', poweron: 'Ligar', allApps: 'Todos os apps', noApps: 'Nada encontrado',
    files: 'Arquivos', browser: 'Navegador', games: 'Jogos', settings: 'Ajustes', calculator: 'Calculadora', notes: 'Notas', paint: 'Pintura', clock: 'Relógio',
    appearance: 'Aparência', cursor: 'Cursor', account: 'Conta', language: 'Idioma', system: 'Sistema', theme: 'Tema',
    runSetup: 'Repetir configuração', reset: 'Redefinir SproutOS', resetD: 'Apaga sua conta, arquivos e ajustes neste dispositivo.', openSettings: 'Abrir ajustes', wallpaper: 'Papel de parede',
    changeWall: 'Mudar papel de parede', refresh: 'Atualizar'
  }
};
OS.L = L; OS.RTL = new Set(['ar', 'he', 'fa', 'ur']);
OS.t = k => { const l = L[OS.S.lang]; return (l && l[k]) || L.en[k] || k; };

/* ---------------- virtual filesystem ---------------- */
const FS = OS.FS = {};
function seedFS() {
  const d = () => ({ t: 'd', c: {} });
  const f = (data) => ({ t: 'f', d: data, m: Date.now() });
  const root = d();
  root.c.Documents = d(); root.c.Pictures = d(); root.c.Downloads = d(); root.c.Desktop = d();
  root.c.Documents.c['Welcome.txt'] = f('Welcome to SproutOS!\n\nThis is a tiny desktop that lives in your browser.\n\n- Double-click an icon on the desktop to open an app.\n- Files, Sprout Code and Sprout Terminal all share this little file system.\n- Install more apps from the Sprout Store.\n- Open Games to play 30 built-in games or import your own game links.\n');
  root.c.Documents.c['hello.html'] = f('<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>Hello from Sprout Code</title>\n<style>\n  body{font-family:system-ui,sans-serif;display:grid;place-items:center;height:100vh;margin:0;background:#e9f4e4;color:#24382d}\n  h1{font-size:44px;margin:0}\n  p{opacity:.7}\n</style>\n</head>\n<body>\n  <div style="text-align:center">\n    <h1>🌱 Hello, Sprout!</h1>\n    <p>Edit this file in Sprout Code and press Run.</p>\n    <button onclick="this.textContent=\'You clicked \'+(++n)+\' times\'">Click me</button>\n  </div>\n<script>var n=0;<\/script>\n</body>\n</html>\n');
  root.c.Documents.c['fizzbuzz.js'] = f('// Press Run in Sprout Code to see the output below.\nfor (let i = 1; i <= 20; i++) {\n  console.log(i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : i);\n}\n');
  return root;
}
let ROOT = LS.get('fs', null);
if (!ROOT || ROOT.t !== 'd') ROOT = seedFS();
FS.root = () => ROOT;
FS.save = () => { const ok = LS.set('fs', ROOT); if (!ok && OS.toast) OS.toast('Storage is full — file not saved'); return ok; };
FS.parts = p => String(p).split('/').filter(Boolean);
FS.norm = (base, p) => {
  p = String(p || '').trim();
  if (p === '~') p = '/';
  let parts = p.startsWith('/') ? [] : FS.parts(base);
  FS.parts(p).forEach(s => { if (s === '.') return; if (s === '..') parts.pop(); else parts.push(s); });
  return '/' + parts.join('/');
};
FS.get = path => {
  let n = ROOT;
  for (const s of FS.parts(path)) { if (!n || n.t !== 'd' || !Object.prototype.hasOwnProperty.call(n.c, s)) return null; n = n.c[s]; }
  return n;
};
FS.dir = path => FS.parts(path).slice(0, -1).join('/');
FS.base = path => FS.parts(path).slice(-1)[0] || '';
FS.join = (a, b) => FS.norm(a, b);
FS.list = path => { const n = FS.get(path); if (!n || n.t !== 'd') return []; return Object.keys(n.c).map(k => ({ name: k, node: n.c[k] })).sort((a, b) => (a.node.t === b.node.t ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.node.t === 'd' ? -1 : 1)); };
FS.size = n => n.t === 'f' ? (n.d || '').length : Object.keys(n.c).reduce((s, k) => s + FS.size(n.c[k]), 0);
FS.validName = n => !!n && !/[\/\\]/.test(n) && n !== '.' && n !== '..' && n.length <= 80;
FS.unique = (dir, name) => {
  const d = FS.get(dir); if (!d || !d.c[name]) return name;
  const m = name.match(/^(.*?)(\.[^.]*)?$/); const stem = m[1], ext = m[2] || '';
  for (let i = 2; i < 999; i++) { const n = stem + ' ' + i + ext; if (!d.c[n]) return n; }
  return name + Date.now();
};
FS.mkdir = (path) => {
  let n = ROOT;
  for (const s of FS.parts(path)) {
    if (!Object.prototype.hasOwnProperty.call(n.c, s)) n.c[s] = { t: 'd', c: {} };
    n = n.c[s]; if (n.t !== 'd') return null;
  }
  FS.save(); return n;
};
FS.write = (path, data, extra) => {
  const dirp = '/' + FS.dir(path), name = FS.base(path);
  if (!FS.validName(name)) return false;
  const d = FS.get(dirp); if (!d || d.t !== 'd') return false;
  const ex = d.c[name]; if (ex && ex.t === 'd') return false;
  d.c[name] = Object.assign({ t: 'f', d: data, m: Date.now() }, extra || {});
  return FS.save();
};
FS.read = path => { const n = FS.get(path); return n && n.t === 'f' ? n.d : null; };
FS.rm = path => {
  const dirp = '/' + FS.dir(path), name = FS.base(path); const d = FS.get(dirp);
  if (!d || !d.c[name] || !FS.parts(path).length) return false;
  delete d.c[name]; FS.save(); return true;
};
FS.mv = (from, to) => {
  const n = FS.get(from); if (!n) return false;
  const dp = '/' + FS.dir(to), name = FS.base(to), d = FS.get(dp);
  if (!d || d.t !== 'd' || !FS.validName(name) || d.c[name]) return false;
  if (n.t === 'd' && (to + '/').startsWith(from + '/')) return false;
  const fd = FS.get('/' + FS.dir(from)); delete fd.c[FS.base(from)]; d.c[name] = n; FS.save(); return true;
};
FS.cp = (from, to) => {
  const n = FS.get(from); if (!n) return false;
  const dp = '/' + FS.dir(to), name = FS.base(to), d = FS.get(dp);
  if (!d || d.t !== 'd' || !FS.validName(name) || d.c[name]) return false;
  d.c[name] = JSON.parse(JSON.stringify(n)); FS.save(); return true;
};
FS.ext = name => { const m = /\.([^.]+)$/.exec(name); return m ? m[1].toLowerCase() : ''; };
FS.isImage = n => n && n.t === 'f' && /^data:image\//.test(n.d || '');
FS.fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

/* ---------------- time helpers ---------------- */
OS.tz = () => {
  if (OS.S.tz && OS.S.tz !== 'auto') return OS.S.tz;
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; }
};
OS.fmtTime = (d, secs) => {
  const o = { hour: 'numeric', minute: '2-digit', hour12: !OS.S.h24 }; if (secs) o.second = '2-digit';
  try { return d.toLocaleTimeString([], Object.assign({ timeZone: OS.tz() }, o)); } catch (e) { return d.toLocaleTimeString([], o); }
};
OS.fmtDate = (d, long) => {
  const o = long ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' } : { month: 'short', day: 'numeric' };
  try { return d.toLocaleDateString([], Object.assign({ timeZone: OS.tz() }, o)); } catch (e) { return d.toLocaleDateString([], o); }
};
OS.tzList = () => {
  try { if (Intl.supportedValuesOf) return Intl.supportedValuesOf('timeZone'); } catch (e) { }
  return ['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Madrid', 'Africa/Cairo', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland'];
};

/* ---------------- wallpapers ---------------- */
let wid = 0;
function hillsSVG(sky, cols, sun) {
  const ys = [480, 565, 650, 735];
  const shapes = [
    y => `M0 ${y} C260 ${y - 110} 480 ${y + 60} 760 ${y - 30} S1260 ${y - 140} 1600 ${y - 20} L1600 900 L0 900Z`,
    y => `M0 ${y + 20} C300 ${y + 90} 560 ${y - 90} 880 ${y - 10} S1380 ${y + 80} 1600 ${y - 40} L1600 900 L0 900Z`,
    y => `M0 ${y - 20} C220 ${y - 80} 520 ${y + 70} 840 ${y + 10} S1320 ${y - 90} 1600 ${y + 20} L1600 900 L0 900Z`,
    y => `M0 ${y} C320 ${y + 60} 600 ${y - 60} 900 ${y + 10} S1400 ${y + 70} 1600 ${y - 10} L1600 900 L0 900Z`
  ];
  let s = '<svg class="wsvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><rect width="1600" height="900" fill="' + sky + '"/>';
  if (sun) s += '<circle cx="1210" cy="250" r="74" fill="' + sun + '" opacity=".9"/>';
  cols.forEach((c, i) => { s += '<path class="wh h' + i + '" d="' + shapes[i % 4](ys[i]) + '" fill="' + c + '"/>'; });
  return s + '</svg>';
}
function starsHTML(n, seed) {
  let x = seed || 7, s = '';
  const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
  for (let i = 0; i < n; i++) s += '<circle class="st" cx="' + (rnd() * 1600).toFixed(0) + '" cy="' + (rnd() * 600).toFixed(0) + '" r="' + (1 + rnd() * 2.2).toFixed(1) + '" style="animation-delay:' + (rnd() * 5).toFixed(1) + 's"/>';
  return s;
}
const cloudG = (cls, x, y, sc) => '<g class="cl ' + cls + '" transform="translate(' + x + ',' + y + ') scale(' + sc + ')" fill="#3f3223"><circle cx="70" cy="90" r="60"/><circle cx="150" cy="50" r="75"/><circle cx="240" cy="85" r="55"/><rect x="10" y="85" width="290" height="65" rx="32"/></g>';
const WALLS = {
  live: { name: 'Sprout drift', live: true },
  night: { name: 'Night sky', live: true },
  aurora: { name: 'Aurora', live: true },
  fireflies: { name: 'Fireflies', live: true },
  sunbeam: { name: 'Sunbeam', sky: '#fff1c9', sun: '#fffbe8', cols: ['#e8c25a', '#b9c557', '#6f9a3c'] },
  blossom: { name: 'Blossom', sky: '#fde7ee', sun: '#fff6f9', cols: ['#f1a7bf', '#d17a9e', '#8f4a73', '#5a2d4c'] },
  bamboo: { name: 'Bamboo', sky: '#dff5ec', sun: '#f4fffa', cols: ['#7fcfae', '#3fa384', '#1d6b5a'] },
  stone: { name: 'Stone', sky: '#e8ebf0', sun: '#fafbfd', cols: ['#aab4c4', '#7886a0', '#475675', '#2b3650'] },
  bloom: { name: 'Bloom', sky: '#fff' },
  meadow: { name: 'Meadow', sky: '#e3f4e1', sun: '#fffbe6', cols: ['#9bd08f', '#5fa86a', '#2f6f48'] },
  ocean: { name: 'Ocean', sky: '#e1f0fa', sun: '#f6fbff', cols: ['#7bb2d6', '#4a89b7', '#2d5f87'] },
  dusk: { name: 'Dusk', sky: '#f1e6f7', sun: '#faf3fc', cols: ['#b88fd6', '#8a64b3', '#5a3d85'] }
};
OS.WALLS = WALLS;
OS.wallHTML = id => {
  const w = WALLS[id] || WALLS.live; const k = ++wid;
  if (id === 'live' || !WALLS[id]) return '<div class="wl-live"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></div>';
  if (id === 'night') {
    return '<div class="wl-night"><svg class="wsvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><defs><mask id="mm' + k + '"><rect width="1600" height="900" fill="#fff"/><circle cx="1290" cy="212" r="86" fill="#000"/></mask></defs><rect width="1600" height="900" fill="#17110c"/>' +
      starsHTML(70, 11).replace(/class="st"/g, 'class="st" fill="#fff"') +
      cloudG('c1', 330, 190, 1.05) + cloudG('c2', 820, 420, 1.5) + cloudG('c3', -120, 420, 1.2) +
      '<circle cx="1210" cy="250" r="98" fill="#f6e6d2" mask="url(#mm' + k + ')"/>' +
      '<path d="M0 820 C260 760 480 880 760 800 S1260 730 1600 800 L1600 900 L0 900Z" fill="#2a1f15"/><path d="M0 860 C320 820 600 900 900 850 S1400 810 1600 860 L1600 900 L0 900Z" fill="#1b140d"/></svg></div>';
  }
  if (id === 'bloom') return '<div class="wl-bloom"><i class="m1"></i><i class="m2"></i><i class="m3"></i></div>';
  if (id === 'aurora') return '<div class="wl-aurora"><i class="a1"></i><i class="a2"></i><i class="a3"></i><svg class="wsvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><g fill="#fff">' + starsHTML(46, 5) + '</g><path d="M0 790 C300 730 560 840 860 770 S1360 720 1600 780 L1600 900 L0 900Z" fill="#06100f"/></svg></div>';
  if (id === 'fireflies') {
    let f = '', x = 21; const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
    for (let i = 0; i < 24; i++) f += '<b style="left:' + (rnd() * 100).toFixed(1) + '%;top:' + (40 + rnd() * 50).toFixed(1) + '%;animation-delay:' + (rnd() * 6).toFixed(1) + 's;animation-duration:' + (5 + rnd() * 6).toFixed(1) + 's"></b>';
    return '<div class="wl-fire">' + hillsSVG('#0b1a14', ['#12301f', '#0e2619', '#0a1d13']) + f + '</div>';
  }
  return '<div class="wl-static">' + hillsSVG(w.sky, w.cols, w.sun) + '</div>';
};

/* ---------------- cursors ---------------- */
const CUR_SIZE = { s: 20, m: 28, l: 40 };
const arrowSVG = (sz, fill, stroke) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.5 1.4L9 20z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.4" stroke-linejoin="round"/></svg>';
OS.curSVG = (id, sz) => {
  const A = OS.S.accent, hd = '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24">';
  if (id === 'bark') return arrowSVG(sz, '#3b2a1a', '#fff');
  if (id === 'petal') return arrowSVG(sz, '#fff', '#d0467a');
  if (id === 'sprout') return hd + '<path d="M4 2l13 8.500-5.800 1.200L8 18z" fill="' + A + '" stroke="#fff" stroke-width="1.400" stroke-linejoin="round"/><path d="M13 15c1.500-3.500 5-4 8-3-1 3-4 5-8 3z" fill="#7bd88f" stroke="#fff" stroke-width="1"/></svg>';
  if (id === 'seed') return hd + '<ellipse cx="12" cy="12" rx="5" ry="7.500" transform="rotate(35 12 12)" fill="#8a5a2b" stroke="#fff" stroke-width="1.800"/><path d="M9 9l6 6" stroke="#fff" stroke-opacity=".5" stroke-width="1.200"/></svg>';
  if (id === 'leaf') return hd + '<path d="M3 3c10 0 18 4 18 12 0 3.500-2.500 6-6 6C7 21 3 13 3 3z" fill="' + A + '" stroke="#fff" stroke-width="1.400" stroke-linejoin="round"/><path d="M3 3l11 11" stroke="#fff" stroke-opacity=".6" stroke-width="1.200"/></svg>';
  if (id === 'drop') return hd + '<path d="M12 2c4 5 7 8.500 7 12a7 7 0 0 1-14 0c0-3.500 3-7 7-12z" fill="#3aa6e8" stroke="#fff" stroke-width="1.500"/><path d="M8.500 14a3.500 3.500 0 0 0 3 3.400" stroke="#fff" stroke-opacity=".7" fill="none" stroke-width="1.300"/></svg>';
  if (id === 'ornament') return hd + '<rect x="9.500" y="1.500" width="5" height="4" rx="1" fill="#e8c26a"/><circle cx="12" cy="14" r="8.500" fill="#c8372d"/><path d="M5 13c3 3.200 11 3.200 14-2" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.600"/><circle cx="9" cy="11" r="1.600" fill="#fff" fill-opacity=".55"/></svg>';
  return arrowSVG(sz, '#111', '#fff');
};
OS.CURSORS = [['system', 'System'], ['bark', 'Bark'], ['petal', 'Petal'], ['sprout', 'Sprout'], ['leaf', 'Leaf'], ['seed', 'Seed'], ['drop', 'Droplet'], ['ornament', 'Ornament']];
const CUR_HOT = { seed: [.5, .5], drop: [.5, .1], leaf: [.12, .12], ornament: [.5, .5], sprout: [.17, .08] };
function curCSS() {
  const S = OS.S, sz = CUR_SIZE[S.cursorSize] || 28;
  let url = null, hx = 0, hy = 0;
  if (S.cursor === 'custom' && S.cursorImg) { url = S.cursorImg; }
  else if (S.cursor && S.cursor !== 'system') {
    url = 'data:image/svg+xml,' + encodeURIComponent(OS.curSVG(S.cursor, sz));
    const hh = CUR_HOT[S.cursor] || [4 / 24, 2 / 24]; hx = Math.round(sz * hh[0]); hy = Math.round(sz * hh[1]);
  }
  if (!url) return '';
  const c = 'url("' + url + '") ' + hx + ' ' + hy + ', auto';
  return 'html,html *{cursor:' + c + ' !important}input:not([type=checkbox]):not([type=range]):not([type=file]),textarea{cursor:text !important}';
}

/* ---------------- apply everything ---------------- */
OS.apply = function () {
  const S = OS.S, r = document.documentElement, A = S.accent, dark = S.theme === 'dark';
  r.setAttribute('data-os', S.theme);
  if (dark) r.setAttribute('data-sprout', 'moss'); else r.removeAttribute('data-sprout');
  r.style.setProperty('--osAccent', A);
  const mix = (p, c) => 'color-mix(in srgb,' + A + ' ' + p + '%,' + c + ')';
  const set = (k, v) => r.style.setProperty(k, v);
  if (dark) {
    set('--accent', mix(62, '#fff')); set('--accent2', A); set('--accentSoft', mix(26, '#17120f')); set('--onAccent', '#0d0a08');
    set('--bg', mix(7, '#0f0c0a')); set('--surface', mix(10, '#17120f')); set('--surface2', mix(12, '#1e1813')); set('--surface3', mix(18, '#2a211a'));
    set('--ink', '#f1e9de'); set('--muted', '#a99b8c'); set('--line', mix(16, '#2b221b')); set('--stage', mix(6, '#080605'));
  } else {
    set('--accent', A); set('--accent2', mix(68, '#fff')); set('--accentSoft', mix(16, '#fff')); set('--onAccent', '#fff');
    set('--bg', mix(5, '#f7f4ee')); set('--surface', '#fffdf9'); set('--surface2', mix(8, '#f2eee6')); set('--surface3', mix(14, '#e9e3d8'));
    set('--ink', mix(28, '#1a1410')); set('--muted', mix(22, '#7a6e63')); set('--line', mix(18, '#e7e0d3')); set('--stage', mix(30, '#0d130f'));
  }
  document.body.classList.toggle('xmas', !!S.xmas);
  { const pf = S.prefs, osx = $('#os');
    document.body.classList.toggle('nomotion', !pf.motion);
    document.body.classList.toggle('bold', !!pf.bold);
    if (osx) {
      osx.classList.toggle('no-glass', !pf.glass); osx.classList.toggle('sq', !pf.round); osx.classList.toggle('hc', !!pf.contrast); osx.classList.toggle('tb-top', !!pf.tbTop);
      osx.style.setProperty('--dico', pf.icons + 'px'); osx.style.setProperty('--tbico', pf.tbIcons + 'px');
      osx.style.setProperty('--dockH', (pf.tbIcons + 16) + 'px');
    }
  }
  r.lang = S.lang; const osr = $('#os'); if (osr) osr.dir = OS.RTL.has(S.lang) ? 'rtl' : 'ltr';
  let st = $('#oscur'); if (!st) { st = el('style'); st.id = 'oscur'; document.head.appendChild(st); }
  st.textContent = curCSS();
  const wall = $('#wall');
  if (wall && wall.dataset.id !== S.wall) { wall.dataset.id = S.wall; wall.innerHTML = OS.wallHTML(S.wall); }
  OS.snow && OS.snow(!!S.xmas);
  OS.emit && OS.emit('apply');
};
const subs = {};
OS.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
OS.emit = (ev, a) => { (subs[ev] || []).forEach(f => { try { f(a); } catch (e) { console.error(e); } }); };

/* snow */
let snowRAF = 0, flakes = [];
OS.snow = function (on) {
  const c = $('#snow'); if (!c) return;
  if (!on) { cancelAnimationFrame(snowRAF); snowRAF = 0; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; return; }
  c.style.display = 'block';
  if (snowRAF) return;
  const g = c.getContext('2d');
  const fit = () => { const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); window.addEventListener('resize', fit);
  const W = () => c.clientWidth, H = () => c.clientHeight;
  flakes = []; for (let i = 0; i < 110; i++) flakes.push({ x: Math.random() * W(), y: Math.random() * H(), r: 1 + Math.random() * 2.6, v: 18 + Math.random() * 38, d: Math.random() * 6.28 });
  let last = performance.now();
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!document.hidden) {
      g.clearRect(0, 0, W(), H()); g.fillStyle = 'rgba(255,255,255,.88)';
      flakes.forEach(f => {
        f.y += f.v * dt; f.d += dt; f.x += Math.sin(f.d) * 14 * dt;
        if (f.y > H() + 6) { f.y = -6; f.x = Math.random() * W(); }
        g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
      });
    }
    snowRAF = requestAnimationFrame(tick);
  };
  snowRAF = requestAnimationFrame(tick);
};

/* ---------------- icons & tiles ---------------- */
const G = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + d + '</svg>';
OS.ico = {
  files: G('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" fill-opacity=".22"/>'),
  browser: G('<circle cx="12" cy="12" r="9"/><path d="M15.700 8.300l-2.100 5.300-5.300 2.100 2.100-5.300z" fill="currentColor" fill-opacity=".3"/>'),
  code: G('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14"/>'),
  terminal: G('<path d="M5 7l5 5-5 5M12 17h7"/>'),
  games: G('<rect x="2" y="7" width="20" height="11" rx="5.500" fill="currentColor" fill-opacity=".18"/><path d="M7 10v5M4.500 12.500h5"/><circle cx="15.500" cy="11.500" r="1" fill="currentColor"/><circle cx="18" cy="13.500" r="1" fill="currentColor"/>'),
  store: G('<path d="M5 8h14l-1 12H6z" fill="currentColor" fill-opacity=".2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  settings: G('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  calculator: G('<rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M8 7h8"/><path d="M8.500 12h.01M12 12h.01M15.500 12h.01M8.500 16h.01M12 16h.01M15.500 16h.01" stroke-width="2.400"/>'),
  notes: G('<path d="M6 3h8l5 5v13H6z" fill="currentColor" fill-opacity=".16"/><path d="M9 12h7M9 16h7"/>'),
  paint: G('<path d="M12 3a9 9 0 1 0 0 18c1.600 0 2.100-1.100 1.500-2.200-.6-1.200.2-2.600 1.700-2.600H18a3 3 0 0 0 3-3C21 7 17 3 12 3z" fill="currentColor" fill-opacity=".14"/><circle cx="7.500" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7.500" r="1" fill="currentColor"/>'),
  clock: G('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  lock: G('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  power: G('<path d="M12 3v8"/><path d="M6.300 6.800a8 8 0 1 0 11.400 0"/>'),
  search: G('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'),
  up: G('<path d="M12 19V6M6 11l6-6 6 6"/>'),
  folderPlus: G('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/>'),
  filePlus: G('<path d="M6 3h8l5 5v13H6z"/><path d="M12 11v6M9 14h6"/>'),
  upload: G('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'),
  download: G('<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>'),
  trash: G('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  edit: G('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  play: G('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'),
  save: G('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
  plus: G('<path d="M12 5v14M5 12h14"/>'),
  folderOpen: G('<path d="M3 8a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H3z"/><path d="M3 11h19l-2 8H5z"/>'),
  doc: G('<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>'),
  image: G('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.800"/><path d="M4 18l5-5 4 4 3-3 5 5"/>'),
  folder: G('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" fill-opacity=".25"/>'),
  close: G('<path d="M6 6l12 12M18 6L6 18"/>'),
  min: G('<path d="M5 12h14"/>'),
  max: G('<rect x="5" y="5" width="14" height="14" rx="2.500"/>'),
  restore: G('<rect x="4" y="8" width="12" height="12" rx="2.500"/><path d="M8 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2"/>'),
  chevL: G('<path d="M15 5l-7 7 7 7"/>'), chevR: G('<path d="M9 5l7 7-7 7"/>'),
  refresh: G('<path d="M20 11a8 8 0 1 0-2.300 5.700M20 4v7h-7"/>'),
  home: G('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" fill="currentColor" fill-opacity=".18"/>'),
  external: G('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  wifi: G('<path d="M2.500 9a14 14 0 0 1 19 0M5.500 12.500a9.500 9.500 0 0 1 13 0M8.700 16a5 5 0 0 1 6.600 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>'),
  user: G('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  check: G('<path d="M5 12l5 5 9-10"/>'),
  eraser: G('<path d="M4 16l9-9 6 6-6 6H8z"/><path d="M10 20h10"/>'),
  undo: G('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  stopwatch: G('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 3h6"/>'),
  globe: G('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  /* profile glyphs */
  monitor: G('<rect x="3" y="4" width="18" height="12" rx="2.500"/><path d="M8 20h8M12 16v4"/>'),
  volume: G('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" fill-opacity=".2"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'),
  shield: G('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  grid: G('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><path d="M16.800 13.500v6.500M13.500 16.800H20"/>'),
  access: G('<circle cx="12" cy="4.500" r="1.800"/><path d="M5 8.500l7 1.500 7-1.500M12 10v4l-3 6M12 14l3 6"/>'),
  info: G('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500h.01" stroke-width="2.200"/>'),
  wifiOff: G('<path d="M2.500 9a14 14 0 0 1 4-2.500M21.500 9a14 14 0 0 0-8.500-3.900M5.500 12.500a9.500 9.500 0 0 1 3-1.800M18.500 12.500a9.500 9.500 0 0 0-3-1.800M8.700 16a5 5 0 0 1 6.600 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/><path d="M3 3l18 18"/>'),
  pin: G('<path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z" fill="currentColor" fill-opacity=".2"/><path d="M12 15v6"/>'),
  p_cup: G('<path d="M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z" fill="currentColor" fill-opacity=".3"/><path d="M16 10h1.500a2.500 2.500 0 0 1 0 5H16M9 3c-1 1 1 2 0 3M13 3c-1 1 1 2 0 3"/>'),
  p_sprout: G('<path d="M12 21v-9"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3 2.500-5 6-5 0 3-2.500 5-6 5z" fill="currentColor" fill-opacity=".3"/>'),
  p_leaf: G('<path d="M5 19C5 10 10 5 20 5c0 10-5 15-14 15" fill="currentColor" fill-opacity=".3"/><path d="M5 19c3-5 6-8 10-10"/>'),
  p_sun: G('<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity=".3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'),
  p_moon: G('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z" fill="currentColor" fill-opacity=".3"/>'),
  p_mountain: G('<path d="M2 19l7-11 4 6 3-4 6 9z" fill="currentColor" fill-opacity=".3"/><circle cx="17" cy="6" r="1.500"/>')
};
OS.PROFILE_ICONS = ['p_cup', 'p_sprout', 'p_leaf', 'p_sun', 'p_moon', 'p_mountain'];
OS.tile = (id, size) => {
  const a = OS.apps && OS.apps[id]; const v = a ? a.variant : 'accent';
  const sz = size || 56;
  if (a && a.logo) return '<span class="otile t-logo" style="--ts:' + sz + 'px"><img src="logo.png" alt=""></span>';
  return '<span class="otile t-' + v + '" style="--ts:' + sz + 'px">' + (OS.ico[a ? a.glyph : id] || '') + '</span>';
};
OS.avatarHTML = (u, sz) => {
  u = u || OS.S.user; sz = sz || 40;
  const st = 'width:' + sz + 'px;height:' + sz + 'px;font-size:' + Math.round(sz * .42) + 'px';
  if (u.photo) return '<span class="oav" style="' + st + ';background-image:url(' + u.photo + ')"></span>';
  if (u.icon && OS.ico[u.icon]) return '<span class="oav" style="' + st + ';background:' + esc(u.color) + '">' + OS.ico[u.icon] + '</span>';
  const ch = (u.name || '?').trim().charAt(0).toUpperCase() || '?';
  return '<span class="oav" style="' + st + ';background:' + esc(u.color) + '">' + esc(ch) + '</span>';
};

/* ---------------- UI helpers ---------------- */
OS.toast = msg => {
  const box = $('#otoasts'); if (!box) return;
  const t = el('div', 'otoast', esc(msg)); box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2400);
};
OS.modal = function (opt) {
  return new Promise(res => {
    const host = $('#omodals') || document.body;
    const back = el('div', 'omodal-back'); const m = el('div', 'omodal'); if (opt.width) m.style.width = opt.width + 'px';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    if (opt.title) m.appendChild(el('h3', '', esc(opt.title)));
    const body = el('div', 'omb'); if (typeof opt.body === 'string') body.innerHTML = opt.body; else if (opt.body) body.appendChild(opt.body); m.appendChild(body);
    const foot = el('div', 'omf');
    let done = false;
    const close = v => { if (done) return; done = true; document.removeEventListener('keydown', kd, true); back.classList.add('out'); setTimeout(() => back.remove(), 150); if (opt.onClose) opt.onClose(); res(v); };
    (opt.buttons || [{ label: 'OK', value: true, primary: true }]).forEach(b => {
      const bt = el('button', 'obtn' + (b.primary ? ' pri' : '') + (b.danger ? ' dng' : ''), esc(b.label));
      bt.addEventListener('click', () => close(typeof b.value === 'function' ? b.value() : b.value)); foot.appendChild(bt);
    });
    m.appendChild(foot); back.appendChild(m); host.appendChild(back);
    const kd = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(opt.cancelValue === undefined ? null : opt.cancelValue); }
      else if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { const p = foot.querySelector('.pri'); if (p) { e.preventDefault(); p.click(); } }
    };
    document.addEventListener('keydown', kd, true);
    back.addEventListener('pointerdown', e => { if (e.target === back && opt.dismiss !== false) close(opt.cancelValue === undefined ? null : opt.cancelValue); });
    setTimeout(() => { const f = m.querySelector('input,textarea,.pri'); if (f) { f.focus(); if (f.select && f.tagName === 'INPUT') f.select(); } }, 30);
    if (opt.ready) opt.ready(m, close);
  });
};
OS.prompt = (title, def, ok, label) => {
  const inp = el('input', 'oinp'); inp.value = def || ''; inp.spellcheck = false;
  const wrap = el('div'); if (label) wrap.appendChild(el('label', 'olab', esc(label))); wrap.appendChild(inp);
  return OS.modal({ title, body: wrap, buttons: [{ label: 'Cancel', value: null }, { label: ok || 'OK', primary: true, value: () => inp.value }], cancelValue: null });
};
OS.confirm = (title, msg, ok, danger) => OS.modal({ title, body: '<p class="omp">' + esc(msg || '') + '</p>', buttons: [{ label: 'Cancel', value: false }, { label: ok || 'OK', primary: true, danger: !!danger, value: true }], cancelValue: false });
OS.alert = (title, msg) => OS.modal({ title, body: '<p class="omp">' + esc(msg || '') + '</p>', buttons: [{ label: 'OK', primary: true, value: true }] });

let ctxClose = null;
OS.ctx = (x, y, items) => {
  if (ctxClose) ctxClose();
  const host = $('#os') || document.body;
  const m = el('div', 'octx');
  items.forEach(it => {
    if (it === '-') { m.appendChild(el('hr')); return; }
    const b = el('button', it.danger ? 'dng' : '', (it.icon ? '<i>' + (OS.ico[it.icon] || '') + '</i>' : '') + esc(it.label));
    if (it.disabled) b.disabled = true;
    b.addEventListener('click', () => { close(); it.fn && it.fn(); }); m.appendChild(b);
  });
  host.appendChild(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(6, Math.min(x, window.innerWidth - r.width - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
  const off = e => { if (!m.contains(e.target)) close(); };
  const esc2 = e => { if (e.key === 'Escape') close(); };
  function close() { m.remove(); document.removeEventListener('pointerdown', off, true); document.removeEventListener('keydown', esc2, true); window.removeEventListener('blur', close); ctxClose = null; }
  setTimeout(() => { document.addEventListener('pointerdown', off, true); document.addEventListener('keydown', esc2, true); window.addEventListener('blur', close); }, 0);
  ctxClose = close; return close;
};

/* ---------------- safe expression evaluator (calculator + terminal) ---------------- */
OS.evalExpr = function (src) {
  const s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
  let i = 0;
  const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log10, ln: Math.log, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round };
  const CN = { pi: Math.PI, e: Math.E };
  function num() {
    const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw new Error('Unexpected input'); i += m[0].length; return parseFloat(m[0]);
  }
  function prim() {
    if (s[i] === '(') { i++; const v = add(); if (s[i] !== ')') throw new Error('Missing )'); i++; return v; }
    const w = /^[a-z]+/i.exec(s.slice(i));
    if (w) { const n = w[0].toLowerCase(); i += n.length; if (n in CN) return CN[n]; if (n in FN) { if (s[i] !== '(') throw new Error('Expected ('); i++; const v = add(); if (s[i] !== ')') throw new Error('Missing )'); i++; return FN[n](v); } throw new Error('Unknown ' + n); }
    return num();
  }
  function pct() { let v = prim(); while (s[i] === '%') { i++; v /= 100; } return v; }
  function pow() { const b = pct(); if (s[i] === '^') { i++; return Math.pow(b, un()); } return b; }
  function un() { if (s[i] === '-') { i++; return -un(); } if (s[i] === '+') { i++; return un(); } return pow(); }
  function mul() { let v = un(); while (s[i] === '*' || s[i] === '/') { const o = s[i++]; const r = un(); v = o === '*' ? v * r : v / r; } return v; }
  function add() { let v = mul(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const r = mul(); v = o === '+' ? v + r : v - r; } return v; }
  if (!s) throw new Error('Empty');
  const v = add(); if (i < s.length) throw new Error('Unexpected ' + s[i]);
  if (!isFinite(v)) throw new Error('Math error');
  return v;
};

/* ============================================================
   Window manager
   ============================================================ */
const WM = OS.WM = { wins: [], z: 20, seq: 0, active: null, listeners: [] };
OS.apps = {};
const area = () => { const w = $('#wins'); return { W: w ? w.clientWidth : innerWidth, H: w ? w.clientHeight : innerHeight }; };
const isSmall = () => innerWidth < 760;
WM.onChange = f => WM.listeners.push(f);
WM.emit = () => {
  window.__sproutBlock = !(WM.active && WM.active.app === 'games' && !WM.active.min && !WM.active.hidden);
  WM.listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });
};
WM.visible = () => WM.wins.filter(w => !w.hidden);
WM.open = function (id, args) {
  const app = OS.apps[id]; if (!app) return null;
  let w = app.single ? WM.wins.find(x => x.app === id) : null;
  if (w) {
    if (w.hidden) { w.hidden = false; w.el.classList.remove('hidden'); }
    if (w.min) WM.restore(w);
    WM.focus(w); if (w.api && w.api.onArgs) w.api.onArgs(args || {}); return w;
  }
  const { W, H } = area();
  const ww = Math.min(app.w || 780, W - 20), hh = Math.min(app.h || 520, H - 16);
  const n = WM.seq++ % 7;
  const x = Math.max(8, Math.min(W - ww - 8, 70 + n * 34)), y = Math.max(8, Math.min(H - hh - 8, 28 + n * 30));
  const e = el('div', 'owin');
  e.innerHTML = '<div class="otitle"><span class="ot-ico">' + OS.tile(id, 22) + '</span><span class="ot-name"></span><span class="ot-sp"></span>' +
    '<button class="oc" data-w="min" aria-label="Minimize">' + OS.ico.min + '</button><button class="oc" data-w="max" aria-label="Maximize">' + OS.ico.max + '</button><button class="oc cl" data-w="close" aria-label="Close">' + OS.ico.close + '</button></div><div class="obody"></div>' +
    ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => '<i class="rz ' + d + '" data-d="' + d + '"></i>').join('');
  Object.assign(e.style, { left: x + 'px', top: y + 'px', width: ww + 'px', height: hh + 'px' });
  const win = { id: ++WM.seq + '_' + id, app: id, el: e, body: e.querySelector('.obody'), min: false, max: false, hidden: false, pre: null, x, y, w: ww, h: hh, minW: app.minW || 340, minH: app.minH || 240 };
  win.setTitle = t => { e.querySelector('.ot-name').textContent = t; win.title = t; WM.emit(); };
  win.close = () => WM.close(win);
  $('#wins').appendChild(e);
  win.setTitle(OS.t(app.name) || app.name);
  WM.wins.push(win);
  wire(win);
  if (isSmall() || app.maximized) WM.toggleMax(win, true);
  WM.focus(win);
  try { win.api = app.create(win, args || {}) || {}; } catch (err) { console.error(err); win.body.innerHTML = '<div class="owerr">This app crashed: ' + esc(err.message) + '</div>'; win.api = {}; }
  return win;
};
function wire(win) {
  const e = win.el, tb = e.querySelector('.otitle');
  e.addEventListener('pointerdown', () => { if (WM.active !== win) WM.focus(win); }, true);
  e.querySelectorAll('.oc').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation(); const a = b.dataset.w;
    if (a === 'min') WM.minimize(win); else if (a === 'max') WM.toggleMax(win); else WM.close(win);
  }));
  tb.addEventListener('dblclick', ev => { if (ev.target.closest('.oc')) return; WM.toggleMax(win); });
  let drag = null;
  tb.addEventListener('pointerdown', ev => {
    if (ev.target.closest('.oc') || ev.button !== 0) return;
    if (isSmall()) return;
    const r = e.getBoundingClientRect(), ar = $('#wins').getBoundingClientRect();
    drag = { sx: ev.clientX, sy: ev.clientY, ox: r.left - ar.left, oy: r.top - ar.top, moved: false, ar };
    try { tb.setPointerCapture(ev.pointerId); } catch (x) { }
  });
  tb.addEventListener('pointermove', ev => {
    if (!drag) return;
    const dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      if (win.max || win.pre) {
        const pw = win.pre ? win.pre.w : win.w, ph = win.pre ? win.pre.h : win.h;
        const frac = (ev.clientX - drag.ar.left) / drag.ar.width;
        win.max = false; e.classList.remove('max'); win.pre = null;
        win.w = pw; win.h = ph; e.style.width = pw + 'px'; e.style.height = ph + 'px';
        drag.ox = ev.clientX - drag.ar.left - pw * frac; drag.oy = ev.clientY - drag.ar.top - 16; drag.sx = ev.clientX; drag.sy = ev.clientY;
        syncMaxIcon(win);
      }
    }
    const { W, H } = area();
    win.x = Math.max(-win.w + 120, Math.min(W - 90, drag.ox + (ev.clientX - drag.sx)));
    win.y = Math.max(0, Math.min(H - 36, drag.oy + (ev.clientY - drag.sy)));
    e.style.left = win.x + 'px'; e.style.top = win.y + 'px';
    drag.edge = ev.clientY - drag.ar.top <= 3 ? 't' : ev.clientX - drag.ar.left <= 3 ? 'l' : ev.clientX - drag.ar.left >= W - 3 ? 'r' : '';
    showSnap(drag.edge);
  });
  const end = ev => {
    if (!drag) return; const d = drag; drag = null; showSnap('');
    try { tb.releasePointerCapture(ev.pointerId); } catch (x) { }
    if (!d.moved) return;
    if (d.edge === 't') WM.toggleMax(win, true);
    else if (d.edge === 'l' || d.edge === 'r') WM.snap(win, d.edge);
  };
  tb.addEventListener('pointerup', end); tb.addEventListener('pointercancel', end);
  e.querySelectorAll('.rz').forEach(h => {
    let rs = null;
    h.addEventListener('pointerdown', ev => {
      if (win.max || isSmall() || ev.button !== 0) return; ev.preventDefault(); ev.stopPropagation();
      rs = { sx: ev.clientX, sy: ev.clientY, x: win.x, y: win.y, w: win.w, h: win.h, d: h.dataset.d };
      win.pre = null; try { h.setPointerCapture(ev.pointerId); } catch (x) { }
    });
    h.addEventListener('pointermove', ev => {
      if (!rs) return; const { W, H } = area();
      const dx = ev.clientX - rs.sx, dy = ev.clientY - rs.sy; let { x, y, w, h: hh } = rs;
      if (rs.d.includes('e')) w = Math.max(win.minW, Math.min(W - x, rs.w + dx));
      if (rs.d.includes('s')) hh = Math.max(win.minH, Math.min(H - y, rs.h + dy));
      if (rs.d.includes('w')) { const nw = Math.max(win.minW, rs.w - dx); x = rs.x + (rs.w - nw); w = nw; }
      if (rs.d.includes('n')) { const nh = Math.max(win.minH, rs.h - dy); y = Math.max(0, rs.y + (rs.h - nh)); hh = rs.h - (y - rs.y); hh = Math.max(win.minH, hh); }
      Object.assign(win, { x, y, w, h: hh });
      Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
    });
    const re = ev => { if (!rs) return; rs = null; try { h.releasePointerCapture(ev.pointerId); } catch (x) { } win.api && win.api.onResize && win.api.onResize(); };
    h.addEventListener('pointerup', re); h.addEventListener('pointercancel', re);
  });
}
function showSnap(edge) {
  let s = $('#snapprev'); if (!s) { s = el('div'); s.id = 'snapprev'; $('#wins').appendChild(s); }
  s.dataset.e = edge || ''; s.classList.toggle('on', !!edge);
}
function syncMaxIcon(win) { const b = win.el.querySelector('[data-w=max]'); if (b) b.innerHTML = win.max ? OS.ico.restore : OS.ico.max; }
WM.toggleMax = function (win, force) {
  if (win.pre) { Object.assign(win, win.pre); win.pre = null; Object.assign(win.el.style, { left: win.x + 'px', top: win.y + 'px', width: win.w + 'px', height: win.h + 'px' }); if (!force) { syncMaxIcon(win); win.api && win.api.onResize && win.api.onResize(); return; } }
  win.max = force === true ? true : !win.max;
  win.el.classList.toggle('max', win.max); syncMaxIcon(win);
  setTimeout(() => win.api && win.api.onResize && win.api.onResize(), 30);
};
WM.snap = function (win, side) {
  const { W, H } = area(); win.pre = { x: win.x, y: win.y, w: win.w, h: win.h };
  const hw = Math.floor(W / 2);
  Object.assign(win, { x: side === 'l' ? 0 : hw, y: 0, w: hw, h: H });
  Object.assign(win.el.style, { left: win.x + 'px', top: '0px', width: win.w + 'px', height: win.h + 'px' });
  setTimeout(() => win.api && win.api.onResize && win.api.onResize(), 30);
};
WM.focus = function (win) {
  if (!win) return;
  win.el.style.zIndex = ++WM.z; WM.active = win;
  WM.wins.forEach(w => w.el.classList.toggle('active', w === win));
  WM.emit(); win.api && win.api.onFocus && win.api.onFocus();
};
WM.blur = function () { WM.active = null; WM.wins.forEach(w => w.el.classList.remove('active')); WM.emit(); };
WM.minimize = function (win) {
  win.min = true; win.el.classList.add('min');
  if (WM.active === win) { WM.active = null; const nx = WM.visible().filter(w => !w.min).sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0]; if (nx) WM.focus(nx); else WM.blur(); } else WM.emit();
};
WM.restore = function (win) { win.min = false; win.el.classList.remove('min'); WM.focus(win); };
WM.close = function (win) {
  const app = OS.apps[win.app];
  if (win.api && win.api.onClose && win.api.onClose() === false) return;
  if (app && app.keep) { win.hidden = true; win.min = false; win.el.classList.remove('min'); win.el.classList.add('hidden'); }
  else {
    win.el.classList.add('closing');
    setTimeout(() => win.el.remove(), 140);
    WM.wins = WM.wins.filter(w => w !== win);
    try { win.api && win.api.destroy && win.api.destroy(); } catch (e) { console.error(e); }
  }
  if (WM.active === win) { WM.active = null; const nx = WM.visible().filter(w => !w.min).sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0]; if (nx) WM.focus(nx); else WM.emit(); } else WM.emit();
};
WM.closeAll = function () { WM.wins.slice().forEach(w => { w.hidden = false; WM.close(w); }); };
WM.toggleFromDock = function (win) {
  if (win.min) WM.restore(win); else if (WM.active === win) WM.minimize(win); else WM.focus(win);
};
window.addEventListener('resize', () => {
  const { W, H } = area();
  WM.wins.forEach(w => {
    if (isSmall() && !w.max) { WM.toggleMax(w, true); return; }
    if (w.max || w.pre) return;
    w.w = Math.min(w.w, W - 4); w.h = Math.min(w.h, H - 4);
    w.x = Math.max(-w.w + 120, Math.min(W - 90, w.x)); w.y = Math.max(0, Math.min(H - 36, w.y));
    Object.assign(w.el.style, { left: w.x + 'px', top: w.y + 'px', width: w.w + 'px', height: w.h + 'px' });
  });
});
OS.open = (id, args) => WM.open(id, args);
})();
