function metricForOperation(data, operation) {
  return data.metrics[`api_operation_duration{operation:${operation.id}}`];
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function formatNumber(value, digits = 2) {
  return typeof value === 'number' && Number.isFinite(value)
    ? value.toFixed(digits)
    : 'sem amostras';
}

function operationRows(data, operations, thresholdMs) {
  return operations.map((operation) => {
    const metric = metricForOperation(data, operation);
    const values = metric && metric.values ? metric.values : {};
    const p95 = values['p(95)'];
    return {
      label: operation.label,
      p95,
      passed: typeof p95 === 'number' && p95 < thresholdMs
    };
  });
}

function checksRate(data) {
  const metric = data.metrics.checks;
  return metric && metric.values ? metric.values.rate : undefined;
}

function httpFailureRate(data) {
  const metric = data.metrics.http_req_failed;
  return metric && metric.values ? metric.values.rate : undefined;
}

export function buildHtmlReport(data, operations, metadata) {
  const rows = operationRows(data, operations, metadata.thresholdMs);
  const checkRate = checksRate(data);
  const failureRate = httpFailureRate(data);
  const passed = rows.every((row) => row.passed) &&
    checkRate === 1 &&
    typeof failureRate === 'number' &&
    failureRate < 0.01;
  const tableRows = rows.map((row) => `
    <tr>
      <td>${escapeHtml(row.label)}</td>
      <td>${formatNumber(row.p95)}</td>
      <td class="${row.passed ? 'pass' : 'fail'}">${row.passed ? 'PASS' : 'FAIL'}</td>
    </tr>`).join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Relatorio k6 - API de Compras</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; color: #172033; background: #f3f5f8; }
    body { margin: 0; padding: 2rem; }
    main { max-width: 960px; margin: 0 auto; padding: 2rem; background: #fff; border-radius: 12px; box-shadow: 0 4px 20px #18243a12; }
    h1 { margin-top: 0; }
    .meta { color: #526078; line-height: 1.7; }
    .status { padding: .8rem 1rem; border-radius: 8px; font-weight: 700; }
    .pass { color: #147d45; }
    .fail { color: #b42318; }
    .status.pass { background: #e8f7ee; }
    .status.fail { background: #fff0ef; }
    table { width: 100%; border-collapse: collapse; margin: 1.5rem 0; }
    th, td { padding: .8rem; border-bottom: 1px solid #e6eaf0; text-align: left; }
    th { background: #f7f8fa; }
    .footnote { color: #667085; font-size: .9rem; }
  </style>
</head>
<body>
  <main>
    <h1>Relatorio de performance - API de Compras</h1>
    <p class="meta">Gerado em ${escapeHtml(new Date().toISOString())}<br>
      Base URL: ${escapeHtml(metadata.baseUrl)}<br>
      Perfil: ${metadata.maxVUs} VUs; ramp-up ${escapeHtml(metadata.rampUp)}; sustentacao ${escapeHtml(metadata.holdDuration)}<br>
      Threshold: p95 &lt; ${metadata.thresholdMs} ms
    </p>
    <p class="status ${passed ? 'pass' : 'fail'}">Resultado geral: ${passed ? 'PASS' : 'FAIL'} |
      checks: ${formatNumber(checkRate === undefined ? undefined : checkRate * 100)}% |
      requisicoes com falha: ${formatNumber(failureRate === undefined ? undefined : failureRate * 100)}%
    </p>
    <table>
      <thead><tr><th>Operacao</th><th>p95 (ms)</th><th>Threshold</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
    <p class="footnote">O p95 e calculado sobre a duracao total das requisicoes da operacao. O resultado geral exige todos os thresholds e verificacoes de status aprovados.</p>
  </main>
</body>
</html>`;
}

export function buildTextSummary(data, operations, metadata) {
  const rows = operationRows(data, operations, metadata.thresholdMs);
  const checkRate = checksRate(data);
  const failureRate = httpFailureRate(data);
  const lines = [
    'Resumo de performance k6 - API de Compras',
    `Perfil: ${metadata.maxVUs} VUs; ramp-up ${metadata.rampUp}; sustentacao ${metadata.holdDuration}`,
    `Threshold por operacao: p95 < ${metadata.thresholdMs} ms`,
    ''
  ];

  for (const row of rows) {
    lines.push(`${row.label}: p95=${formatNumber(row.p95)} ms; ${row.passed ? 'PASS' : 'FAIL'}`);
  }

  lines.push(
    '',
    `Checks: ${formatNumber(checkRate === undefined ? undefined : checkRate * 100)}%`,
    `Requisicoes com falha: ${formatNumber(failureRate === undefined ? undefined : failureRate * 100)}%`
  );
  return `${lines.join('\n')}\n`;
}
