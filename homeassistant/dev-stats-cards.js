// dev-stats cards for Home Assistant: render the entities of the dev-stats-collector (sensor.dev_stats_*)
const P = 'sensor.dev_stats_';
const ACTIVE = ['queued', 'waiting', 'pending', 'requested', 'in_progress'];
const RUN_STATES = {
    queued:          ['Wartet', 'mdi:timer-sand', 'var(--warning-color)'],
    waiting:         ['Wartet', 'mdi:timer-sand', 'var(--warning-color)'],
    pending:         ['Wartet', 'mdi:timer-sand', 'var(--warning-color)'],
    requested:       ['Wartet', 'mdi:timer-sand', 'var(--warning-color)'],
    in_progress:     ['Läuft', 'mdi:loading', 'var(--info-color, #4fc3f7)'],
    success:         ['Erfolgreich', 'mdi:check-circle', 'var(--success-color)'],
    failure:         ['Fehlgeschlagen', 'mdi:close-circle', 'var(--error-color)'],
    startup_failure: ['Startfehler', 'mdi:close-circle', 'var(--error-color)'],
    timed_out:       ['Zeitüberschreitung', 'mdi:clock-alert', 'var(--error-color)'],
    cancelled:       ['Abgebrochen', 'mdi:cancel', 'var(--disabled-color)'],
    skipped:         ['Übersprungen', 'mdi:debug-step-over', 'var(--disabled-color)'],
    neutral:         ['Neutral', 'mdi:minus-circle', 'var(--disabled-color)'],
};
const PUBLISH = {
    success:     ['Publish ok', 'var(--success-color)', 'rgba(76,175,80,.18)'],
    failure:     ['Publish fehlgeschlagen', 'var(--error-color)', 'rgba(244,67,54,.20)'],
    in_progress: ['Publish läuft', 'var(--info-color, #4fc3f7)', 'rgba(79,195,247,.20)'],
    queued:      ['Publish wartet', 'var(--warning-color)', 'rgba(255,152,0,.20)'],
};
const SOURCES = [
    ['github', 'GitHub', 'mdi:github'],
    ['npm', 'npm', 'mdi:npm'],
    ['search_console', 'Google', 'mdi:google'],
    ['bing', 'Bing', 'mdi:microsoft-bing'],
    ['app_store', 'App Store', 'mdi:apple'],
    ['play_store', 'Play', 'mdi:google-play'],
];

const esc = (value) => String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const fmt = (value, digits = 0) => value == null || isNaN(value) ? '–' : Number(value).toLocaleString('de-DE', {maximumFractionDigits: digits, minimumFractionDigits: digits});

const duration = (seconds) => {
    const s = Math.max(0, Math.round(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = String(s % 60).padStart(2, '0');

    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
};

const ago = (iso) => {
    const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (s < 60) {
        return 'gerade eben';
    }
    if (s < 3600) {
        return `vor ${Math.floor(s / 60)} Min.`;
    }
    if (s < 86400) {
        return `vor ${Math.floor(s / 3600)} Std.`;
    }
    const d = Math.floor(s / 86400);

    return d === 1 ? 'gestern' : `vor ${d} Tagen`;
};

const spark = (points, color, height, fill = false) => {
    const values = (points || []).map((point) => point.value);
    if (values.length < 2) {
        return '';
    }
    const max  = Math.max(...values, 1);
    const step = 100 / (values.length - 1);
    const line = values.map((value, index) => `${(index * step).toFixed(1)},${(height - value / max * (height - 3) - 1).toFixed(1)}`).join(' ');

    return `<svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" style="width:100%;height:${fill ? '100%' : height + 'px'};display:block">`
        + `<polygon points="0,${height} ${line} 100,${height}" fill="${color}" fill-opacity=".16"/>`
        + `<polyline points="${line}" fill="none" stroke="${color}" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
};

const navigate = (path) => {
    history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', {detail: {replace: false}}));
};

const CSS = `
    :host { display: block; height: 100%; }
    ha-card { height: 100%; box-sizing: border-box; padding: 14px 16px; overflow: hidden; display: flex; flex-direction: column; gap: 10px; }
    ha-card.flat { background: none; border: none; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; padding: 0; }
    ha-card.flat::before { display: none; }
    ha-card.link { cursor: pointer; }
    ha-icon { --mdc-icon-size: 20px; flex: none; }
    .head { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .title { font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .muted { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pill { flex: none; font-size: 11px; font-weight: 700; letter-spacing: .04em; padding: 3px 9px; border-radius: 10px; white-space: nowrap; }
    .scroll { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; overflow: auto; }
    .item { padding: 12px 14px; border-radius: 16px; background: rgba(255,255,255,.04); display: flex; flex-direction: column; gap: 8px; }
    .cells { display: grid; gap: 6px 10px; align-items: center; }
    .cell b { display: block; font-size: 16px; font-weight: 600; white-space: nowrap; }
    .cell span { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; }
    .big { font-size: 24px; font-weight: 600; line-height: 1; white-space: nowrap; }
`;

const cell = (value, label) => `<div class="cell"><b>${value}</b><span>${label}</span></div>`;

class DevStatsCard extends HTMLElement {
    setConfig(config) {
        this.config = config || {};
        if (this.shadowRoot === null) {
            this.attachShadow({mode: 'open'});
        }
    }

    set hass(hass) {
        const ids = this.entityIds(hass.states);
        const key = ids.map((id) => {
            const state = hass.states[id];

            return state === undefined ? '-' : `${id}=${state.state}@${state.last_updated}`;
        }).join(';');
        if (key === this.lastKey) {
            return;
        }
        this.lastKey = key;
        this.states  = hass.states;
        this.render();
    }

    attr(id, name) {
        const state = this.states[P + id];

        return state === undefined ? undefined : state.attributes[name];
    }

    cardClass() {
        return this.config.flat === true ? 'flat' : '';
    }

    /** Every entity the card depends on, the card renders again when one of them changes. */
    entityIds(states) {
        return Object.keys(states).filter((id) => id.startsWith(P));
    }

    getCardSize() {
        return 4;
    }

    ids(pattern) {
        return Object.keys(this.states).map((id) => (id.match(pattern) || [])[1]).filter(Boolean);
    }

    label(id, cut) {
        const state = this.states[P + id];
        const name  = state === undefined ? id : String(state.attributes.friendly_name || id);
        const index = name.indexOf(cut);

        return index > 0 ? name.slice(0, index) : name;
    }

    num(id) {
        const state = this.states[P + id];
        const value = state === undefined ? NaN : parseFloat(state.state);

        return isNaN(value) ? null : value;
    }

    render() {
        this.shadowRoot.innerHTML = `<style>${CSS}${this.style()}</style><ha-card class="${this.cardClass()}">${this.content()}</ha-card>`;
        if (this.config.navigate) {
            const card = this.shadowRoot.querySelector('ha-card');
            card.classList.add('link');
            card.addEventListener('click', () => navigate(this.config.navigate));
        }
    }

    state(id) {
        const state = this.states[P + id];

        return state === undefined ? null : state.state;
    }

    style() {
        return '';
    }
}

class DevStatsRunsCard extends DevStatsCard {
    connectedCallback() {
        clearInterval(this.timer);
        this.timer = setInterval(() => this.tick(), 1000);
    }

    content() {
        const seen = new Set();
        const runs = [...(this.attr('github_running', 'runs') || []), ...(this.attr('github_latest_runs', 'runs') || [])].filter((run) => {
            if (seen.has(run.url)) {
                return false;
            }
            seen.add(run.url);

            return true;
        });
        runs.sort((a, b) => (ACTIVE.includes(b.state) ? 1 : 0) - (ACTIVE.includes(a.state) ? 1 : 0) || String(b.started_at || b.updated_at).localeCompare(String(a.started_at || a.updated_at)));

        const active = runs.filter((run) => ACTIVE.includes(run.state)).length;
        const rate   = this.num('github_success_rate');
        const pill   = active > 0
            ? `<span class="pill" style="background:rgba(79,195,247,.22);color:var(--info-color, #4fc3f7)">${active} ${active === 1 ? 'läuft' : 'laufen'}</span>`
            : '<span class="pill" style="background:rgba(127,127,127,.18);color:var(--secondary-text-color)">alles ruhig</span>';

        const rows = runs.slice(0, this.config.max || 6).map((run) => {
            const [label, icon, color] = RUN_STATES[run.state] || [run.state, 'mdi:help-circle', 'var(--disabled-color)'];
            const isActive             = ACTIVE.includes(run.state);
            const time                 = isActive
                ? (run.started_at ? `<span class="time live" data-start="${esc(run.started_at)}">${duration((Date.now() - Date.parse(run.started_at)) / 1000)}</span>` : '<span class="time">–</span>')
                : `<span class="time">${run.duration_seconds == null ? '–' : duration(run.duration_seconds)}</span>`;
            const when                 = isActive ? label : `<span data-ago="${esc(run.updated_at)}">${ago(run.updated_at)}</span>`;

            return `<div class="row ${isActive ? 'active' : ''} ${color.includes('error') ? 'failed' : ''}" style="--c:${color}">`
                + `<ha-icon class="${run.state === 'in_progress' ? 'spin' : ''}" icon="${icon}"></ha-icon>`
                + `<div style="min-width:0"><div class="line1"><span class="repo">${esc(run.repository)}</span><span class="muted">${esc(run.workflow)} · ${esc(run.branch || '')}</span></div>`
                + `<div class="muted" style="font-size:13px;margin-top:2px">${esc(run.commit || run.title)}</div></div>`
                + `<div class="side">${time}<span class="muted" style="font-size:11px">${when}</span></div>`
                + `${isActive ? '<div class="bar"></div>' : ''}</div>`;
        }).join('');

        return `<div class="head"><ha-icon icon="mdi:github" style="--mdc-icon-size:24px;color:var(--primary-color)"></ha-icon><span class="title">Pipelines</span>`
            + `<span class="muted">${rate === null ? '' : Math.round(rate) + ' % Erfolg · 30 Tage'}</span><span style="margin-left:auto"></span>${pill}</div>`
            + `<div class="list">${rows || '<div class="muted" style="font-size:14px">Keine Läufe</div>'}</div>`;
    }

    disconnectedCallback() {
        clearInterval(this.timer);
    }

    entityIds() {
        return [`${P}github_running`, `${P}github_latest_runs`, `${P}github_success_rate`];
    }

    getCardSize() {
        return 6;
    }

    style() {
        return `
            .list { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
            .row { position: relative; overflow: hidden; display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; padding: 9px 12px; border-radius: 14px; background: rgba(255,255,255,.04); flex: none; }
            .row.active { background: rgba(79,195,247,.10); box-shadow: inset 0 0 0 1.5px var(--c); }
            .row.failed { background: rgba(244,67,54,.10); }
            .row ha-icon { --mdc-icon-size: 26px; color: var(--c); }
            .spin { animation: spin 1.2s linear infinite; }
            @keyframes spin { to { transform: rotate(360deg); } }
            .line1 { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
            .repo { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: none; max-width: 60%; }
            .side { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
            .time { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
            .time.live { color: var(--c); }
            .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: linear-gradient(90deg, transparent, var(--c), transparent); background-size: 50% 100%; background-repeat: no-repeat; animation: slide 1.6s ease-in-out infinite; }
            @keyframes slide { from { background-position: -50% 0; } to { background-position: 150% 0; } }
        `;
    }

    tick() {
        if (this.shadowRoot === null) {
            return;
        }
        this.shadowRoot.querySelectorAll('[data-start]').forEach((element) => {
            element.textContent = duration((Date.now() - Date.parse(element.dataset.start)) / 1000);
        });
        this.shadowRoot.querySelectorAll('[data-ago]').forEach((element) => {
            element.textContent = ago(element.dataset.ago);
        });
    }
}

class DevStatsStatusCard extends DevStatsCard {
    content() {
        const color = (state) => state === 'ok' ? 'var(--success-color)' : state === 'error' ? 'var(--error-color)' : 'var(--disabled-color)';
        let bad     = 0;
        const items = SOURCES.map(([id, label, icon]) => {
            const state = this.state(`${id}_status`) || 'unavailable';
            const text  = ({error: 'Fehler', ok: 'ok', pending: 'startet'})[state] || 'offline';
            if (state !== 'ok') {
                bad++;
            }

            return `<div class="src" style="${state === 'error' ? 'background:rgba(244,67,54,.16)' : ''}"><ha-icon icon="${icon}" style="--mdc-icon-size:17px;color:${color(state)}"></ha-icon>`
                + `<span style="font-size:13px;font-weight:600;white-space:nowrap">${label}</span><span style="font-size:11px;color:${color(state)};margin-left:auto;padding-left:6px">${text}</span></div>`;
        }).join('');
        const head  = bad > 0 ? `${bad} ${bad === 1 ? 'Quelle' : 'Quellen'} mit Problem` : 'Alle Quellen ok';

        return `<div style="font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${bad > 0 ? 'var(--warning-color)' : 'var(--secondary-text-color)'}">${head}</div>`
            + `<div style="display:grid;grid-template-columns:repeat(${this.config.columns || 2}, minmax(0, 1fr));gap:5px">${items}</div>`;
    }

    entityIds() {
        return SOURCES.map(([id]) => `${P}${id}_status`);
    }

    style() {
        return `
            ha-card { justify-content: center; gap: 6px; min-width: 200px; }
            .src { display: flex; align-items: center; gap: 7px; padding: 5px 10px; border-radius: 12px; background: rgba(255,255,255,.05); }
        `;
    }
}

const KPIS = {
    apps:   {color: '#ba68c8', icon: 'mdi:cellphone', title: 'Apps', ids: ['total_app_downloads']},
    github: {color: '#4fc3f7', icon: 'mdi:github', title: 'GitHub Actions', ids: ['github_runs', 'github_success_rate']},
    npm:    {color: '#ef5350', icon: 'mdi:npm', title: 'npm', ids: ['total_npm_downloads']},
    web:    {color: '#42a5f5', icon: 'mdi:web', title: 'Websites', ids: ['total_website_clicks', 'total_website_impressions']},
};

class DevStatsKpiCard extends DevStatsCard {
    content() {
        const kpi = KPIS[this.config.kind] || KPIS.github;
        let value;
        let sub;
        let series;
        if (this.config.kind === 'npm') {
            value  = fmt(this.num('total_npm_downloads'));
            sub    = `Downloads 30 Tage · ${(this.attr('total_npm_downloads', 'members') || []).length} Pakete`;
            series = this.attr('total_npm_downloads', 'series');
        }
        else if (this.config.kind === 'web') {
            value  = `${fmt(this.num('total_website_clicks'))} Klicks`;
            sub    = `${fmt(this.num('total_website_impressions'))} Impressionen · 30 Tage`;
            series = this.attr('total_website_impressions', 'series');
        }
        else if (this.config.kind === 'apps') {
            value  = fmt(this.num('total_app_downloads'));
            sub    = 'Downloads 30 Tage · App Store & Play';
            series = this.attr('total_app_downloads', 'series');
        }
        else {
            value  = `${fmt(this.num('github_runs'))} Läufe`;
            sub    = `${fmt(this.num('github_success_rate'), 1)} % Erfolg · ${fmt(this.attr('github_runs', 'failed'))} fehlgeschlagen`;
            series = this.attr('github_runs', 'series');
        }

        return `<div class="head"><ha-icon icon="${kpi.icon}" style="--mdc-icon-size:22px;color:${kpi.color}"></ha-icon><span style="font-size:14px;font-weight:600">${kpi.title}</span>`
            + `${this.config.navigate ? '<ha-icon icon="mdi:chevron-right" style="margin-left:auto;--mdc-icon-size:18px;color:var(--secondary-text-color)"></ha-icon>' : ''}</div>`
            + `<div style="flex:none"><div style="font-size:clamp(20px, min(4vh, 12cqi), 44px);font-weight:600;line-height:1.05;white-space:nowrap">${value}</div>`
            + `<div class="muted" style="margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sub}</div></div><div style="flex:1;min-height:34px;display:flex;align-items:flex-end">${spark(series, kpi.color, 34, true)}</div>`;
    }

    entityIds() {
        return (KPIS[this.config.kind] || KPIS.github).ids.map((id) => P + id);
    }

    style() {
        const kpi = KPIS[this.config.kind] || KPIS.github;

        return `ha-card { container-type: inline-size; gap: 6px; background: radial-gradient(circle at 90% 10%, ${kpi.color}22, transparent 60%), var(--ha-card-background, var(--card-background-color)); }`;
    }
}

class DevStatsNpmCard extends DevStatsCard {
    content() {
        const rows = this.ids(/^sensor\.dev_stats_npm_(.+)_downloads$/).sort().map((slug) => {
            const p                    = `npm_${slug}`;
            const name                 = this.label(`${p}_downloads`, ' Downloads').replace(/^npm /, '');
            const [label, color, back] = PUBLISH[this.state(`${p}_publish`)] || [`Publish ${this.state(`${p}_publish`) || '–'}`, 'var(--secondary-text-color)', 'rgba(127,127,127,.18)'];
            const published            = this.attr(`${p}_version`, 'published_at');
            const date                 = published ? new Date(published).toLocaleDateString('de-DE', {day: '2-digit', month: '2-digit', year: '2-digit'}) : '';

            return `<div class="item" style="display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:6px 14px">`
                + `<div style="min-width:0;display:flex;flex-direction:column;gap:7px"><div class="head"><ha-icon icon="mdi:package-variant-closed" style="color:#ef5350"></ha-icon><span class="title">${esc(name)}</span>`
                + `<span class="pill" style="background:rgba(127,127,127,.18);color:var(--secondary-text-color)">v${esc(this.state(`${p}_version`) || '–')}</span></div>`
                + `<div class="head"><span class="pill" style="background:${back};color:${color}">${label}</span><span class="muted">${date}</span></div>`
                + `<div class="cells" style="grid-template-columns:auto auto 1fr">${cell(fmt(this.num(`${p}_downloads_7d`)), '7 Tage')}${cell(fmt(this.num(`${p}_downloads_day`)), 'letzter Tag')}</div></div>`
                + `<div style="display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end"><div class="big">${fmt(this.num(`${p}_downloads`))}</div>`
                + `<div class="muted" style="font-size:11px">Downloads 30 Tage</div><div style="width:100%">${spark(this.attr(`${p}_downloads`, 'series'), '#ef5350', 30)}</div></div></div>`;
        }).join('');

        return `<div class="scroll">${rows || '<div class="muted">Keine Pakete</div>'}</div>`;
    }

    entityIds(states) {
        return Object.keys(states).filter((id) => id.startsWith(`${P}npm_`));
    }
}

class DevStatsSitesCard extends DevStatsCard {
    content() {
        const impressions = (slug) => this.num(`website_${slug}_google_impressions`) || 0;
        const rows        = this.ids(/^sensor\.dev_stats_website_(.+)_google_clicks$/).sort((a, b) => impressions(b) - impressions(a)).map((slug) => {
            const p     = `website_${slug}`;
            const host  = this.label(`${p}_google_clicks`, ' Google');
            const query = (this.attr(`${p}_google_clicks`, 'top_queries') || [])[0];
            const bing  = this.state(`${p}_bing_clicks`) !== null
                ? `<ha-icon icon="mdi:microsoft-bing" style="--mdc-icon-size:16px;color:#00a4ef"></ha-icon>${cell(fmt(this.num(`${p}_bing_clicks`)), 'Klicks')}${cell(fmt(this.num(`${p}_bing_impressions`)), 'Impressionen')}`
                    + `${cell(this.num(`${p}_bing_ctr`) === null ? '–' : fmt(this.num(`${p}_bing_ctr`), 1) + ' %', 'CTR')}<div></div>`
                : '';

            return `<div class="item"><div class="head"><ha-icon icon="mdi:web" style="color:#42a5f5"></ha-icon><span class="title">${esc(host)}</span>`
                + `${query ? `<span class="muted" style="margin-left:auto">Top: ${esc(query.query)}</span>` : ''}</div>`
                + `<div class="cells" style="grid-template-columns:18px repeat(4, minmax(0,1fr))"><ha-icon icon="mdi:google" style="--mdc-icon-size:16px;color:#4285f4"></ha-icon>`
                + `${cell(fmt(this.num(`${p}_google_clicks`)), 'Klicks')}${cell(fmt(this.num(`${p}_google_impressions`)), 'Impressionen')}`
                + `${cell(fmt(this.num(`${p}_google_ctr`), 1) + ' %', 'CTR')}${cell(fmt(this.num(`${p}_google_position`), 1), 'Position')}${bing}</div>`
                + `${spark(this.attr(`${p}_google_impressions`, 'series'), '#42a5f5', 26)}</div>`;
        }).join('');

        return `<div class="scroll">${rows || '<div class="muted">Keine Websites</div>'}</div>`;
    }

    entityIds(states) {
        return Object.keys(states).filter((id) => id.startsWith(`${P}website_`));
    }
}

class DevStatsAppsCard extends DevStatsCard {
    content() {
        const stars = (value) => value === null ? '–' : `★ ${fmt(value, 1)}`;
        const ios   = this.ids(/^sensor\.dev_stats_app_store_(\d+)_downloads$/).map((id) => {
            const p = `app_store_${id}`;

            return {
                cells:  [[fmt(this.num(`${p}_downloads_day`)), 'letzter Tag'], [fmt(this.num(`${p}_redownloads`)), 'Redownloads'],
                         [stars(this.num(`${p}_rating`)), `${this.attr(`${p}_rating`, 'rating_count') || 0} Bewertungen`], [esc(this.state(`${p}_version`) || '–'), 'Version']],
                color:  '#e0e0e0',
                icon:   'mdi:apple',
                main:   this.num(`${p}_downloads`),
                name:   this.label(`${p}_downloads`, ' (App Store)'),
                series: this.attr(`${p}_downloads`, 'series'),
                store:  'App Store',
            };
        });
        const play  = this.ids(/^sensor\.dev_stats_play_store_(.+)_installs$/).map((slug) => {
            const p = `play_store_${slug}`;

            return {
                cells:  [[fmt(this.num(`${p}_installs_day`)), 'letzter Tag'], [fmt(this.num(`${p}_uninstalls`)), 'Deinstall.'],
                         [stars(this.num(`${p}_rating`)), 'Bewertung'], [fmt(this.num(`${p}_active_installs`)), 'aktiv']],
                color:  '#34a853',
                icon:   'mdi:google-play',
                main:   this.num(`${p}_installs`),
                name:   this.label(`${p}_installs`, ' (Google Play)'),
                series: this.attr(`${p}_installs`, 'series'),
                store:  'Google Play',
            };
        });
        const note  = this.state('play_store_status') === 'error' ? '<div class="muted" style="color:var(--warning-color);padding:0 4px">Google Play: noch kein Zugriff auf die Berichte</div>' : '';
        const rows  = [...ios, ...play].sort((a, b) => a.name.localeCompare(b.name) || a.store.localeCompare(b.store)).map((app) => `<div class="item" style="display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:8px 14px">`
            + `<div style="min-width:0;display:flex;flex-direction:column;gap:8px"><div class="head"><ha-icon icon="${app.icon}" style="color:${app.color}"></ha-icon><span class="title">${esc(app.name)}</span><span class="muted" style="flex:none;font-size:11px">${app.store}</span></div>`
            + `<div class="cells" style="grid-template-columns:repeat(4, minmax(0,1fr))">${app.cells.map(([value, label]) => cell(value, label)).join('')}</div></div>`
            + `<div style="display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end"><div class="big">${fmt(app.main)}</div>`
            + `<div class="muted" style="font-size:11px">Downloads 30 Tage</div><div style="width:100%">${spark(app.series, app.color, 28)}</div></div></div>`).join('');

        return `<div class="scroll">${note}${rows || '<div class="muted">Keine Apps</div>'}</div>`;
    }

    entityIds(states) {
        return Object.keys(states).filter((id) => id.startsWith(`${P}app_store_`) || id.startsWith(`${P}play_store_`));
    }
}

const CARDS = {
    'dev-stats-apps-card':   [DevStatsAppsCard, 'Dev Stats Apps', 'App Store and Google Play per app'],
    'dev-stats-kpi-card':    [DevStatsKpiCard, 'Dev Stats KPI', 'Key figure with sparkline (kind: github, npm, web, apps)'],
    'dev-stats-npm-card':    [DevStatsNpmCard, 'Dev Stats npm', 'npm packages with downloads and publish state'],
    'dev-stats-runs-card':   [DevStatsRunsCard, 'Dev Stats Runs', 'GitHub Actions runs with live running time'],
    'dev-stats-sites-card':  [DevStatsSitesCard, 'Dev Stats Websites', 'Search Console and Bing per website'],
    'dev-stats-status-card': [DevStatsStatusCard, 'Dev Stats Status', 'Status of every source of the collector'],
};

window.customCards = window.customCards || [];
for (const [type, [element, name, description]] of Object.entries(CARDS)) {
    if (customElements.get(type) === undefined) {
        customElements.define(type, element);
        window.customCards.push({description, name, type});
    }
}
