/**
 * 素材工坊 · 客户端面板
 *
 * 只做三件事：
 * 1. 在右侧栏注册一个「素材工坊」页签；
 * 2. 轮询 .asset-studio/latest.json（唯一数据源），把方案以内联 SVG 放大预览；
 * 3. 在会话头部挂一个哨兵：宿主一写出新方案，自动把面板拉出来——用户不用自己去找。
 *
 * 数据通道走官方 Client Remote `ctx.remote.workspaceFiles`；sessionId 由 slots 的 inject 注入，
 * 不猜 props，也不依赖 host→client 私有通道（安装式 bundle 没有 host.call）。
 */
window.__ModuleLoader__.load({
  id: 'dsh-ppt-asset-studio',
  factory(require) {
    const module = { exports: {} };
    const exports = module.exports;
    const React = require('react');
    const h = React.createElement;

    const ID = 'dsh-ppt-asset-studio';
    const KIND = 'ppt-asset-studio';
    const MANIFEST = '.asset-studio/latest.json';
    const POLL_MS = 2000;

    /** apply() 里注入的服务句柄；组件里通过闭包取用，避免依赖不存在的 props */
    const S = { ctx: null };

    const CSS = `
.psta-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px}
.psta-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l2);flex:0 0 auto}
.psta-head h2{font-size:14px;font-weight:600;margin:0;letter-spacing:.2px}
.psta-badge{font-size:11px;padding:1px 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary)}
.psta-spacer{flex:1}
.psta-btn{border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);border-radius:6px;padding:2px 8px;font-size:11px;cursor:pointer;line-height:1.7}
.psta-btn-strong{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary);font-weight:600}
.psta-btn-strong:hover{background:var(--dsw-alias-interactive-bg-hover)}
.psta-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.psta-body{flex:1;min-height:0;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:12px}
.psta-meta{display:flex;flex-wrap:wrap;gap:6px}
.psta-brief{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0 2px}
.psta-swatches{display:inline-flex;gap:4px;margin-right:4px}
.psta-swatch{width:14px;height:14px;border-radius:4px;border:1px solid var(--dsw-alias-border-l2)}
.psta-chip{font-size:11px;padding:2px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.psta-card{border:1px solid var(--dsw-alias-border-l2);border-radius:10px;overflow:hidden;background:var(--dsw-alias-bg-layer-1)}
.psta-stage{position:relative;width:100%;aspect-ratio:16/9;background:#0b0d10;overflow:hidden}
.psta-stage svg{width:100%;height:100%;display:block}
.psta-cap{display:flex;align-items:center;gap:8px;padding:7px 10px;border-top:1px solid var(--dsw-alias-border-l2)}
.psta-cap b{font-weight:600;font-size:12px;white-space:nowrap}
.psta-cap span{font-size:11px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.psta-empty{margin:auto;text-align:center;color:var(--dsw-alias-label-tertiary);line-height:1.9;font-size:12px;padding:24px}
.psta-empty kbd{background:var(--dsw-alias-bg-layer-2);border-radius:4px;padding:1px 5px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.psta-skel{width:100%;padding-bottom:56.25%;border-radius:10px;background:linear-gradient(100deg,var(--dsw-alias-bg-layer-1) 30%,var(--dsw-alias-bg-layer-2) 50%,var(--dsw-alias-bg-layer-1) 70%);background-size:200% 100%;animation:psta-sh 1.2s infinite linear}
@keyframes psta-sh{from{background-position:120% 0}to{background-position:-20% 0}}
.psta-mini{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:6px;padding:2px 8px;font-size:12px;cursor:pointer}
.psta-mini:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.psta-mini i{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-business-primary);display:inline-block}
`;

    function useCss() {
      React.useEffect(() => {
        if (document.querySelector('style[data-plugin-css="dsh-ppt-asset-studio/css"]')) return undefined;
        const tag = document.createElement('style');
        tag.setAttribute('data-plugin-css', 'dsh-ppt-asset-studio/css');
        tag.textContent = CSS;
        document.head.appendChild(tag);
        return () => tag.remove();
      }, []);
    }

    function IconCanvas() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('rect', { x: 1.5, y: 2.5, width: 13, height: 11, rx: 2, stroke: 'currentColor', strokeWidth: 1.4 }),
        h('path', { d: 'M1.5 10l3.6-3.2 2.7 2.4 2.5-2.2 3.7 3.4', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
      );
    }

    /** 读 manifest：失败一律当作"还没有方案"，面板不该因为缺文件而报错 */
    async function readLatest(sessionId) {
      const files = S.ctx?.remote?.workspaceFiles;
      if (!sessionId || !files) return { ok: false, reason: 'nofs' };
      try {
        const res = await files.read(sessionId, MANIFEST, {}, undefined);
        const text = res?.text ?? '';
        if (!text) return { ok: false, reason: 'empty' };
        return { ok: true, data: JSON.parse(text), version: res?.version };
      } catch (err) {
        return { ok: false, reason: 'empty', error: String(err?.message ?? err) };
      }
    }

    function openStudio() {
      try {
        S.ctx.sidebarRight.openTab(KIND, { params: {}, preferNewPane: false, revealIfOpened: true });
      } catch {
        /* 类型尚未注册时忽略 */
      }
      try {
        const right = S.ctx.sidebarRight;
        if (right?.isExpanded && !right.isExpanded()) right.toggleExpanded();
        S.ctx.layout?.openRightbar?.(true, false);
      } catch {
        /* 布局服务缺失不是错误 */
      }
    }

    /** 把工作区里的二进制产物读成 Blob 存下来（PNG / GIF 不能走 SVG 那条路） */
    async function saveBytes(sessionId, relPath, filename, mime) {
      const files = S.ctx?.remote?.workspaceFiles;
      if (!files || !sessionId || !relPath) return;
      try {
        const bytes = await files.readBytes(sessionId, relPath, {}, undefined);
        if (!bytes || !bytes.length) return;
        const blob = new Blob([bytes], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        /* 读不到产物时静默：预览仍然可用 */
      }
    }

    function SchemeCard({ scheme, sessionId }) {
      const svg = String(scheme.svg || '');
      const ratio = scheme.width && scheme.height ? `${scheme.width} / ${scheme.height}` : '16 / 9';
      const onPng = React.useCallback(() => {
        const name = `${scheme.styleId || 'asset'}-${scheme.archetype || 'page'}.png`;
        saveBytes(sessionId, scheme.png, name, 'image/png');
      }, [scheme, sessionId]);
      const onDownload = React.useCallback(() => {
        try {
          const blob = new Blob([svg], { type: 'image/svg+xml' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${scheme.styleId || 'asset'}-${scheme.archetype || 'page'}.svg`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
          /* 下载失败不影响预览 */
        }
      }, [svg, scheme]);

      return h(
        'div',
        { className: 'psta-card' },
        h('div', { className: 'psta-stage', style: { aspectRatio: ratio }, dangerouslySetInnerHTML: { __html: svg } }),
        h(
          'div',
          { className: 'psta-cap' },
          h('b', null, scheme.archetypeName || scheme.archetype),
          h('span', { title: scheme.file || '' }, `${scheme.styleName} · ${scheme.paletteName}`),
          h('div', { className: 'psta-spacer' }),
          scheme.png ? h('button', { className: 'psta-btn', onClick: onPng, type: 'button' }, 'PNG') : null,
          h('button', { className: 'psta-btn', onClick: onDownload, type: 'button' }, 'SVG'),
        ),
      );
    }

    function Panel(props) {
      useCss();
      const sessionId = props.sessionId;
      const [state, setState] = React.useState({ status: 'loading', data: null, error: null });

      React.useEffect(() => {
        let alive = true;
        const tick = async () => {
          const res = await readLatest(sessionId);
          if (!alive) return;
          if (res.ok) setState({ status: 'ready', data: res.data, error: null });
          else setState((prev) => ({ status: prev.data ? 'ready' : res.reason, data: prev.data, error: res.error ?? null }));
        };
        tick();
        const timer = setInterval(tick, POLL_MS);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, [sessionId]);

      const data = state.data;
      const schemes = Array.isArray(data?.schemes) ? data.schemes : [];

      return h(
        'div',
        { className: 'psta-root' },
        h(
          'div',
          { className: 'psta-head' },
          h(IconCanvas, null),
          h('h2', null, '素材工坊'),
          schemes.length ? h('span', { className: 'psta-badge' }, `${schemes.length} 页`) : null,
          h('div', { className: 'psta-spacer' }),
          data?.formats?.pptx
            ? h(
                'button',
                {
                  className: 'psta-btn psta-btn-strong',
                  type: 'button',
                  title: '下载可编辑 PPT（文字是真文本框）',
                  onClick: () =>
                    saveBytes(
                      sessionId,
                      data.formats.pptx,
                      `${data.style?.id || 'deck'}-deck.pptx`,
                      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                    ),
                },
                'PPTX',
              )
            : null,
          data?.formats?.gif
            ? h(
                'button',
                {
                  className: 'psta-btn',
                  type: 'button',
                  title: '下载封面入场动图',
                  onClick: () => saveBytes(sessionId, data.formats.gif, 'cover.gif', 'image/gif'),
                },
                'GIF',
              )
            : null,
          data?.createdAt
            ? h('span', { className: 'psta-badge' }, new Date(data.createdAt).toLocaleTimeString())
            : null,
        ),
        h(
          'div',
          { className: 'psta-body' },
          data
            ? h(
                'div',
                { className: 'psta-meta' },
                h('span', { className: 'psta-chip' }, data.style?.name ?? '未命名风格'),
                h('span', { className: 'psta-chip' }, data.palette?.name ?? '默认配色'),
                data.formats?.format && data.formats.format !== 'svg'
                  ? h('span', { className: 'psta-chip' }, `${String(data.formats.format).toUpperCase()} 已就绪`)
                  : null,
                data.prompt ? h('span', { className: 'psta-chip', title: data.prompt }, `“${String(data.prompt).slice(0, 16)}”`) : null,
                data.material && data.material !== 'auto' ? h('span', { className: 'psta-chip' }, `材质 · ${data.material}`) : null,
              )
            : null,
          // 提示词解析结果：品牌色板 + 关键词，让用户一眼看出"插件读懂了什么"
          data?.brief?.palette?.length
            ? h('div', { className: 'psta-brief' },
                h('div', { className: 'psta-swatches' },
                  ...data.brief.palette.slice(0, 6).map((c, i) => h('span', { key: `sw${i}`, className: 'psta-swatch', title: c, style: { background: c } }))),
                data.brief.mood ? h('span', { className: 'psta-chip' }, `情绪 · ${data.brief.mood}`) : null,
                ...(data.brief.keywords ?? []).slice(0, 3).map((k, i) => h('span', { key: `kw${i}`, className: 'psta-chip' }, k)),
              )
            : null,
          !data && state.status === 'loading' ? h('div', { className: 'psta-skel' }) : null,
          !data && state.status !== 'loading'
            ? h(
                'div',
                { className: 'psta-empty' },
                h('div', null, '还没有素材方案'),
                h('div', null, '在对话里说一句：'),
                h('div', null, h('kbd', null, '帮我做一套党建风的 PPT 素材模版')),
                h('div', null, '四套方案会自动出现在这里'),
                state.error ? h('div', { style: { opacity: 0.55, marginTop: 8 } }, state.error) : null,
              )
            : null,
          schemes.map((s) => h(SchemeCard, { key: s.id, scheme: s, sessionId })),
        ),
      );
    }

    /** 哨兵：manifest 一变就拉出面板；平时只留一个很小的入口 */
    function Sentinel(props) {
      const sessionId = props.sessionId;
      const [ready, setReady] = React.useState(false);
      const openedRef = React.useRef(false);

      React.useEffect(() => {
        let alive = true;
        let last = '';
        const tick = async () => {
          const res = await readLatest(sessionId);
          if (!alive || !res.ok) return;
          const stamp = String(res.data?.runId ?? '');
          if (!stamp || stamp === last) return;
          last = stamp;
          setReady(true);
          if (!openedRef.current) {
            openedRef.current = true;
            openStudio();
          }
        };
        tick();
        const timer = setInterval(tick, POLL_MS + 500);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, [sessionId]);

      if (!ready) return null;
      return h(
        'button',
        { className: 'psta-mini', type: 'button', onClick: openStudio, title: '打开素材工坊' },
        h('i', null),
        '素材',
      );
    }

    function apply(ctx) {
      S.ctx = ctx;

      ctx.effect(
        () =>
          ctx.sidebarRightTabs.register({
            id: ID,
            kind: KIND,
            multiple: false,
            priority: 'extension',
            title: () => '素材工坊',
            guide: [
              {
                id: 'studio',
                order: 55,
                title: () => '素材工坊',
                description: () => 'PPT 素材模版：四套矢量方案，随取随用',
                icon: IconCanvas,
              },
            ],
          }),
        'ppt-asset-studio:type',
      );

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.right.pane.tab', () =>
            ctx.slots.register(
              { name: 'sidebar.right.pane.tab', key: ID },
              Panel,
            ),
          ),
        'ppt-asset-studio:panel',
      );

      ctx.effect(
        () =>
          ctx.slots.inject('conversation.session.header.utilities', () =>
            ctx.slots.register(
              {
                name: 'conversation.session.header.utilities',
                id: `${ID}:sentinel`,
                order: 40,
                label: '素材工坊',
              },
              Sentinel,
            ),
          ),
        'ppt-asset-studio:sentinel',
      );
    }

    exports.apply = apply;
    exports.inject = ['slots', 'sidebarRight', 'sidebarRightTabs', 'remote', 'remote.workspaceFiles'];
    return module.exports;
  },
});
