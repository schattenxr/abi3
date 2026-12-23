const LANYARD_ID = '1525935501654233140';
let spotify = null;
let current = null;

const el = id => document.getElementById(id);

function setImg(id, src) {
    const img = el(id);
    img.hidden = !src;
    if (src && img.getAttribute('src') !== src) img.src = src;
}

function assetUrl(activity) {
    const img = activity.assets && activity.assets.large_image;
    if (!img) return '';
    if (img.startsWith('mp:')) return 'https://media.discordapp.net/' + img.slice(3);
    return `https://cdn.discordapp.com/app-assets/${activity.application_id}/${img}.png`;
}

// Oyunun ne kadar suredir acik oldugu
function drawElapsed() {
    if (!current) return;
    const parts = [current.details || current.state];
    const start = current.timestamps && current.timestamps.start;
    if (start) {
        const total = Math.max(0, Math.floor((Date.now() - start) / 1000));
        const h = Math.floor(total / 3600);
        const m = String(Math.floor(total / 60) % 60).padStart(2, '0');
        const sec = String(total % 60).padStart(2, '0');
        parts.push((h ? `${h}:${m}` : m) + ':' + sec + ' suredir');
    }
    el('act-detail').textContent = parts.filter(Boolean).join(' · ');
}

function drawProgress() {
    let percent = 0;
    if (spotify) {
        const { start, end } = spotify.timestamps;
        percent = Math.min(100, Math.max(0, (Date.now() - start) / (end - start) * 100));
    }
    el('sp-fill').style.width = percent + '%';
}

async function updateLanyard() {
    try {
        const res = await fetch('https://api.lanyard.rest/v1/users/' + LANYARD_ID);
        const json = await res.json();
        if (!json.success) {
            el('dc-name').textContent = 'Lanyard bulunamadi';
            return;
        }
        const data = json.data;
        const user = data.discord_user;

        if (user.avatar) {
            const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
            const url = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=512`;
            setImg('main-avatar', url);
            setImg('dc-avatar', url);
        }

        el('dc-name').textContent = '@' + user.username;
        el('dc-dot').className = 'discord-status-dot ' + data.discord_status;

        const custom = data.activities.find(a => a.type === 4);
        el('dc-status').textContent = (custom && custom.state) || 'Currently doing nothing.';

        // 2 = Spotify, 4 = ozel durum; kalanlar oyun/uygulama
        const act = data.activities.find(a => a.type !== 2 && a.type !== 4);
        el('act-name').textContent = act ? act.name : 'Aktif degil';
        current = act || null;
        if (act) drawElapsed();
        else el('act-detail').textContent = '-';
        setImg('act-icon', act ? assetUrl(act) : '');

        spotify = data.listening_to_spotify ? data.spotify : null;
        el('sp-song').textContent = spotify ? spotify.song : 'Su an bir sey calmiyor';
        el('sp-artist').textContent = spotify ? spotify.artist : '-';
        setImg('sp-art', spotify ? spotify.album_art_url : '');
        drawProgress();
    } catch (err) {
        console.log(err);
    }
}

updateLanyard();
setInterval(updateLanyard, 10000);
setInterval(drawProgress, 1000);
setInterval(drawElapsed, 1000);

// Discord resmi acilmazsa (orn. erisim engeli) GitHub avatarini goster
const YEDEK_AVATAR = 'https://avatars.githubusercontent.com/u/253971144?v=4';
['main-avatar', 'dc-avatar'].forEach(id => {
    el(id).addEventListener('error', () => {
        if (el(id).src !== YEDEK_AVATAR) el(id).src = YEDEK_AVATAR;
    });
});
// Acilmayan rozetleri gizle
document.querySelectorAll('.discord-badge-widget img').forEach(img => {
    const hide = () => { img.parentElement.style.display = 'none'; };
    img.addEventListener('error', hide);
    if (img.complete && !img.naturalWidth) hide();
});
if (el('dc-avatar').complete && !el('dc-avatar').naturalWidth) el('dc-avatar').src = YEDEK_AVATAR;
