// Mở rộng hệ thống (P1 / P2 Backlog & Thiết kế đề xuất: FC-18, FC-37, FC-46..FC-52).

import { h, render } from '../dom.js';
import { icon } from '../icons.js';
import { live } from '../live.js';
import { cell, dataTable, pill, tabsBar } from '../ui/parts.js';

const P1_ITEMS = [
  ['FC-18', 'Topology Visualization (đã có bản cơ bản tại /phu-thuoc)', 'Đã có P0/P1'],
  ['FC-37', 'Predictive Monitoring (dự báo ngưỡng)', 'Backlog'],
  ['FC-46', 'Auto Discovery (quét subnet CIDR)', 'Backlog'],
  ['FC-47', 'Auto Registration (đăng ký target tự động)', 'Backlog'],
  ['FC-48', 'Exporter Deployment (cài đặt exporter từ xa)', 'Backlog'],
  ['FC-49', 'Cloud Integration (GCP/AWS connector)', 'Backlog'],
  ['FC-50', 'ML Anomaly Detection (nâng cấp mô hình)', 'Backlog'],
];

const P2_ITEMS = [
  ['FC-51', 'AI Incident Assistant (trợ lý tóm tắt sự cố)', 'Backlog'],
  ['FC-52', 'Telegram Notification (gửi cảnh báo Telegram)', 'Backlog'],
];

export default function extensionsPage() {
  const root = h('div', { class: 'page' });
  let tab = 'roadmap';
  let cidr = '192.168.56.0/24';

  const draw = () => {
    const tabs = tabsBar([
      ['roadmap', () => { tab = 'roadmap'; draw(); }, 'Lộ trình (P1/P2)'],
      ['discover', () => { tab = 'discover'; draw(); }, 'Khám phá (FC-46)'],
      ['register', () => { tab = 'register'; draw(); }, 'Đăng ký (FC-47)'],
      ['exporter', () => { tab = 'exporter'; draw(); }, 'Triển khai Exporter (FC-48)'],
      ['cloud', () => { tab = 'cloud'; draw(); }, 'Cloud (FC-49)'],
    ], tab);

    let content = null;
    if (tab === 'roadmap') {
      const featureList = (items) => h('div', { class: 'form-stack' }, items.map(([code, name, st]) => h('div', {
        class: 'kv-row', style: { padding: '8px 10px', border: '1px solid var(--line)', borderRadius: '8px' },
      }, h('span', null, h('span', { class: 'tag-badge teal', style: { marginRight: '8px' } }, code), h('strong', null, name)),
      pill(st.includes('Đã') ? 'ok' : 'neutral', st))));

      content = h('div', { class: 'board' },
        cell('P1 (7 chức năng đề xuất)', { span: 6 }, featureList(P1_ITEMS)),
        h('div', { class: 'span-6 side-panel' },
          cell('P2 (2 chức năng)', {}, featureList(P2_ITEMS)),
          cell('Cấu hình chức năng (Xem trước)', {},
            h('div', { class: 'form-stack' },
              h('div', { class: 'kv-row' }, h('dt', null, 'Trạng thái triển khai'), h('dd', null, pill('neutral', 'Chưa triển khai thực tế'))),
              h('div', { class: 'kv-row' }, h('dt', null, 'Nguồn (Cloud)'), h('dd', null, 'Cloud (chưa kết nối)')),
              h('div', { class: 'kv-row' }, h('dt', null, 'Kênh thông báo'), h('dd', null, 'Telegram (chưa cấu hình)'))))));
    } else if (tab === 'discover' || tab === 'register') {
      const targets = (live.targets || []).map((t, idx) => ({
        id: idx + 1,
        state: t.health === 'up' ? 'Đã xác thực' : 'Chờ kiểm tra',
        ip: t.labels.instance || '–',
        service: `${t.labels.job || 'exporter'} (${t.labels.host || 'lab'})`,
        ok: t.health === 'up',
      }));
      const dt = dataTable([
        { key: 'id', label: '#', cell: (r) => String(r.id), width: '40px' },
        { key: 'state', label: 'Trạng thái', cell: (r) => pill(r.ok ? 'ok' : 'neutral', r.state) },
        { key: 'ip', label: 'Địa chỉ / Endpoint', cell: (r) => h('code', { class: 'small' }, r.ip) },
        { key: 'service', label: 'Exporter / Target', cell: (r) => r.service },
      ], { rowKey: (r) => `${r.id}-${r.ip}` });
      dt.update(targets);

      content = h('div', { class: 'board' },
        cell('Khám phá Endpoint trong mạng nội bộ (FC-46 · P1)', { span: 8 },
          h('div', { class: 'form-stack' },
            h('div', { class: 'filter-bar' },
              h('div', { class: 'filter-field' }, h('label', null, 'CIDR'), h('input', { value: cidr, oninput: (e) => { cidr = e.target.value; } })),
              pill('warn', 'Chế độ xem trước — nginx chỉ đọc')),
            dt.el)),
        cell('Đăng ký Target (FC-47 · P1)', { span: 4 },
          h('div', { class: 'form-stack' },
            h('p', { class: 'note' }, 'Trong phạm vi Lab N4.7 hiện tại, việc thêm target được quản lý bằng file cấu hình Prometheus để đảm bảo kiểm soát Git.'),
            h('div', { class: 'code-preview' }, `# infra/prometheus/prometheus.yml\n- targets: ['<IP_MAY>:9100']\n  labels:\n    host: host-03`),
            pill('neutral', 'Đọc thêm ở README mục 1'))));
    } else if (tab === 'exporter') {
      content = h('div', { class: 'board' },
        cell('Triển khai Exporter (FC-48 · P1)', { span: 6 },
          h('div', { class: 'kv-list' },
            h('div', { class: 'kv-row' }, h('dt', null, 'Exporter đề xuất'), h('dd', null, 'Node Exporter (Linux :9100) + cAdvisor (:8080)')),
            h('div', { class: 'kv-row' }, h('dt', null, 'Lệnh dựng chuẩn trên VM'), h('dd', null, h('code', { class: 'small' }, './scripts/up.sh host2'))),
            h('div', { class: 'kv-row' }, h('dt', null, 'Trạng thái tự động hóa'), h('dd', null, pill('neutral', 'P1 – Đề xuất'))))),
        cell('Script cài đặt mẫu', { span: 6 },
          h('div', { class: 'code-preview' }, 'docker compose --project-directory . \\\n  -f infra/host2/docker-compose.host2.yml up -d')));
    } else {
      content = h('div', { class: 'board' },
        cell('Kết nối Cloud (FC-49 · P1)', { span: 12 },
          h('div', { class: 'callout' }, icon('extension', 16), h('span', null, 'Chức năng kết nối Cloud (GCP / AWS) nằm trong danh mục mở rộng P1, không kết nối mạng ngoài trong phạm vi Lab N4.7.')),
          h('div', { class: 'kv-list', style: { marginTop: '12px' } },
            h('div', { class: 'kv-row' }, h('dt', null, 'Cloud VM mẫu'), h('dd', null, 'vm-demo-01 (Compute Engine)')),
            h('div', { class: 'kv-row' }, h('dt', null, 'Trạng thái kết nối'), h('dd', null, pill('neutral', 'Chưa kết nối (mô phỏng)'))))));
    }

    render(root,
      h('div', { class: 'page-head' },
        h('div', null, h('h2', null, 'Lộ trình & Tự động mở rộng hệ thống'), h('p', null, 'P1 / P2 — thiết kế đề xuất cho giai đoạn mở rộng sau Lab N4.7.')),
        pill('warn', 'P1 – ĐỀ XUẤT · XEM TRƯỚC')),
      tabs,
      content);
  };

  draw();
  return root;
}
