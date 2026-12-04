/**
 * WaitLess Prototype - Modern Cooperative Dashboard View
 *
 * Implements:
 * - Fleet operations command center with executive KPI tiles
 * - Real-time vehicle telemetry fleet table with visual seat occupancy meters
 * - Interactive fleet map with layer toggles
 * - Route management (create, rename, activate/deactivate)
 * - Passenger demand hotspots & automated dispatch advisories
 * - Fare settings configuration
 * - Operational alerts management (acknowledge/resolve workflow)
 * - Multi-monitor split screen support (dual-screen mode & popout window)
 */

/**
 * Split Screen & Multi-Monitor Controls
 */
function CoSplit() {
  const state = useStoreState();
  const [statusMessage, setStatusMessage] = useState('');
  const currentMode = state.cosplit || 'combined';
  const secondScreenUrl = window.location.href.split('#')[0] + '#map';

  const openSecondWindow = () => {
    updateStoreState((prev) => ({ ...prev, cosplit: 'info' }));
    let popoutWindow = null;
    try {
      popoutWindow = window.open(
        secondScreenUrl,
        'waitless-map',
        'width=1280,height=800'
      );
    } catch (e) {}

    setStatusMessage(
      popoutWindow
        ? 'Map opened in a new window. Drag it onto your second screen.'
        : `The pop-up was blocked. Open this link on your second screen: ${secondScreenUrl}`
    );
  };

  return h(
    'div',
    { className: 'c' },
    h(
      'div',
      { className: 'row', style: { justifyContent: 'space-between' } },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 8 } },
        h(Icons.Monitor, { size: 16, color: 'var(--brand-600)' }),
        h('b', { style: { fontSize: 13 } }, 'Screen Layout'),
        h(InfoTip, {
          title: 'Dual Monitor Sync',
          text: 'Keep fleet tables on your main screen and open #map on a second monitor. Both stay synced.',
        })
      ),
      h(
        'div',
        { className: 'seg', style: { width: 'auto' } },
        [
          ['combined', 'Combined'],
          ['info', 'Info Only'],
          ['map', 'Map Only'],
        ].map(([modeKey, label]) =>
          h(
            'button',
            {
              key: modeKey,
              className: currentMode === modeKey ? 'p' : '',
              onClick: () =>
                updateStoreState((prev) => ({ ...prev, cosplit: modeKey })),
            },
            label
          )
        )
      ),
      h(
        'button',
        {
          className: state.second ? 'p' : '',
          onClick: () =>
            updateStoreState((prev) => ({ ...prev, second: !prev.second })),
          style: { borderRadius: 'var(--radius-full)' },
        },
        state.second ? 'Second Screen: On' : '+ Pop Out Second Screen'
      )
    ),
    statusMessage &&
      h(
        'div',
        { className: 'mu', style: { marginTop: 8, overflowWrap: 'anywhere' } },
        statusMessage
      )
  );
}

/**
 * Embedded Second Screen Device Frame
 */
function SecondScreen() {
  const state = useStoreState();
  const hasDeviceFrames = state.phone !== false;

  return h(
    'div',
    { className: hasDeviceFrames ? 'devm dev2' : 'dev2' },
    h(
      'section',
      {
        className: `panel ${hasDeviceFrames ? 'mon' : ''}`,
        'aria-label': 'Second screen',
      },
      h(
        'h2',
        null,
        h('span', { className: 'ico' }, h(Icons.Monitor, { size: 16 })),
        h('span', null, 'Second Monitor', h('small', null, 'Dedicated fleet map display')),
        h(
          'button',
          {
            style: { marginLeft: 'auto', borderRadius: 'var(--radius-full)', padding: '4px 10px' },
            onClick: () =>
              updateStoreState((prev) => ({ ...prev, second: false })),
          },
          'Close Screen'
        )
      ),
      h(CoopMapScreen, { embed: true })
    )
  );
}

/**
 * Dedicated Fleet Map Display (Used for standalone #map popout or embedded second screen)
 */
function CoopMapScreen({ embed }) {
  const state = useStoreState();
  const [routeFilter, setRouteFilter] = useState('all');
  const [layerVisibility, setLayerVisibility] = useState({
    dm: true,
    tf: true,
    cm: true,
  });
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [viewBox, setViewBox] = useState([0, 0, 100, 70]);

  const mapElementRef = useRef(null);

  useEffect(() => {
    const mapElement = mapElementRef.current;
    if (!mapElement || typeof ResizeObserver === 'undefined') return;

    const handleResize = () => {
      const width = mapElement.clientWidth;
      const height = mapElement.clientHeight;
      if (!width || !height) return;

      const aspect = width / height;
      const targetW = aspect >= 100 / 70 ? 70 * aspect : 100;
      const targetH = aspect >= 100 / 70 ? 70 : 100 / aspect;

      setViewBox((current) => {
        if (
          Math.abs(current[2] - targetW) < 0.5 &&
          Math.abs(current[3] - targetH) < 0.5
        ) {
          return current;
        }
        return [50 - targetW / 2, 35 - targetH / 2, targetW, targetH];
      });
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    observer.observe(mapElement);
    return () => observer.disconnect();
  }, []);

  const filteredRoutes = state.routes.filter(
    (r) => r.active && (routeFilter === 'all' || r.id === routeFilter)
  );
  const filteredVehicles = state.vehicles.filter(
    (v) => routeFilter === 'all' || v.routeId === routeFilter
  );
  const selectedVehicle =
    selectedVehicleId && state.vehicles.find((v) => v.id === selectedVehicleId);

  return h(
    'div',
    {
      style: {
        height: embed ? 'calc(100% - 54px)' : '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: '#ffffff',
      },
    },
    // Top Bar
    h(
      'div',
      {
        className: 'row',
        style: {
          padding: '12px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'linear-gradient(180deg, #ffffff, #f8fbff)',
        },
      },
      h('span', { className: 'logo', style: { width: 32, height: 32, fontSize: 16 } }, 'W'),
      h('b', { style: { fontSize: 15, color: 'var(--brand-900)' } }, 'WaitLess · Fleet Telemetry Display'),
      h(
        Badge,
        { c: state.link ? 'ok' : 'er' },
        state.link ? 'LoRaWAN Connected' : 'Link Offline'
      ),
      h('span', { className: 'sp' }),
      h(
        'select',
        {
          value: routeFilter,
          onChange: (e) => setRouteFilter(e.target.value),
          'aria-label': 'Route',
          style: { padding: '5px 10px' },
        },
        h('option', { value: 'all' }, 'All Routes'),
        state.routes.map((r) => h('option', { key: r.id, value: r.id }, r.name))
      ),
      [
        ['dm', 'Demand Heatmap'],
        ['tf', 'Traffic Heatmap'],
        ['cm', 'Commuters'],
      ].map(([key, label]) =>
        h(
          'label',
          { key, className: 'row', style: { fontSize: 12, cursor: 'pointer' } },
          h('input', {
            type: 'checkbox',
            checked: layerVisibility[key],
            onChange: (e) =>
              setLayerVisibility({ ...layerVisibility, [key]: e.target.checked }),
          }),
          label
        )
      )
    ),

    // Map Area
    h(
      'div',
      {
        ref: mapElementRef,
        className: 'amap',
        style: { flex: 1, minHeight: 0 },
      },
      h(MapView, {
        routes: filteredRoutes,
        vs: filteredVehicles,
        sel: selectedVehicleId,
        onSel: setSelectedVehicleId,
        hot: layerVisibility.dm ? state.demand : [],
        traf: layerVisibility.tf,
        comm: layerVisibility.cm,
        vb: viewBox,
      })
    ),

    // Footer Info
    h(
      'div',
      { style: { padding: '10px 18px', borderTop: '1px solid var(--border-subtle)' } },
      selectedVehicle &&
        h(VCard, { v: selectedVehicle, onSel: () => setSelectedVehicleId(null) }),
      h(Legend),
      h(
        'div',
        { className: 'mu', style: { marginTop: 4 } },
        `${filteredVehicles.length} operating units active on this screen. Real-time synchronized.`
      )
    )
  );
}

/**
 * Three-Way Fare Reconciliation & Tamper Check Panel
 */
function FareReconciliationPanel({ onSelectVehicle }) {
  const state = useStoreState();
  const records = state.reconciliation || [];
  const defaultVehicle = state.vehicles[0] || {
    id: 'v1',
    unit: 'JP-101',
    routeId: (state.routes[0] && state.routes[0].id) || 'r1',
  };

  const [severityFilter, setSeverityFilter] = useState('all');
  const [showEntryDrawer, setShowEntryDrawer] = useState(false);
  const [entryMode, setEntryMode] = useState('manual');
  const [manualForm, setManualForm] = useState({
    vehicleId: defaultVehicle.id,
    shift: 'PM Peak (16:00–20:00)',
    afcsCardTaps: 22,
    afcsRevenue: 308,
    cashPassengers: 29,
    cashRemitted: 390,
    passengerCount: 58,
    studentCheckIns: 24,
    afcsOfflineMins: 0,
  });
  const [csvText, setCsvText] = useState('');
  const [importFeedback, setImportFeedback] = useState({ error: '', success: '' });

  const evaluatedRecords = records.map((rec) => ({
    rec,
    eval: evaluateFareReconciliation(state, rec),
  }));

  const totalRemitted = evaluatedRecords.reduce(
    (sum, item) =>
      sum + (Number(item.rec.afcsRevenue) || 0) + (Number(item.rec.cashRemitted) || 0),
    0
  );
  const flaggedCount = evaluatedRecords.filter(
    (item) => item.eval.severity === 'Flagged' && item.rec.status !== 'Cleared'
  ).length;
  const tamperSignalCount = evaluatedRecords.filter(
    (item) => item.eval.hasTamperSignal && item.rec.status !== 'Cleared'
  ).length;
  const totalEstimatedGap = evaluatedRecords
    .filter((item) => item.rec.status !== 'Cleared' && item.eval.severity !== 'Matched')
    .reduce((sum, item) => sum + item.eval.estimatedGapPhp, 0);

  const countBySeverity = (sev) =>
    evaluatedRecords.filter((item) => item.eval.severity === sev).length;

  const filteredRecords = evaluatedRecords.filter(
    (item) => severityFilter === 'all' || item.eval.severity === severityFilter
  );

  const selectedVehicleForForm =
    state.vehicles.find((v) => v.id === manualForm.vehicleId) || defaultVehicle;
  const manualPreviewEval = evaluateFareReconciliation(state, manualForm);

  const createNeutralVarianceAlert = (rec, evalResult) => ({
    id: `a_rec_${getCurrentTimestamp()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'Fare Variance',
    vehicleId: rec.vehicleId,
    msg: `${rec.unit} (${rec.shift}) flagged for review: ${
      evalResult.reasons[0] || `${evalResult.passengerVariance} pax variance`
    }.`,
    sev: evalResult.severity === 'Flagged' ? 'High' : 'Moderate',
    at: getCurrentTimestamp(),
    status: 'Open',
  });

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const vehicle = selectedVehicleForForm;
    const timestamp = getCurrentTimestamp();
    const newRecord = {
      id: `rec_${timestamp}`,
      vehicleId: vehicle.id,
      unit: vehicle.unit,
      routeId: vehicle.routeId,
      shift: (manualForm.shift || '').trim() || 'Shift Entry',
      afcsCardTaps: Math.max(0, Number(manualForm.afcsCardTaps) || 0),
      afcsRevenue: Math.max(0, Number(manualForm.afcsRevenue) || 0),
      cashPassengers: Math.max(0, Number(manualForm.cashPassengers) || 0),
      cashRemitted: Math.max(0, Number(manualForm.cashRemitted) || 0),
      passengerCount: Math.max(0, Number(manualForm.passengerCount) || 0),
      studentCheckIns: Math.max(0, Number(manualForm.studentCheckIns) || 0),
      afcsOfflineMins: Math.max(0, Number(manualForm.afcsOfflineMins) || 0),
      source: 'Manual Shift Log',
      status: 'Open',
      at: timestamp,
    };

    const evalResult = evaluateFareReconciliation(state, newRecord);
    updateStoreState((prev) => ({
      ...prev,
      reconciliation: [newRecord, ...(prev.reconciliation || [])],
      alerts:
        evalResult.severity === 'Flagged'
          ? [createNeutralVarianceAlert(newRecord, evalResult), ...prev.alerts]
          : prev.alerts,
    }));

    setImportFeedback({
      error: '',
      success: `Logged ${newRecord.unit} (${newRecord.shift}) — Status: ${evalResult.label}.`,
    });
  };

  const handleCsvFileSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvText(String(ev.target.result || ''));
      setImportFeedback({ error: '', success: `Loaded "${file.name}". Click Import & Reconcile.` });
    };
    reader.readAsText(file);
  };

  const handleCsvImport = () => {
    const { records: parsedRecords, errors } = parseReconciliationCsv(csvText, state);
    if (errors.length && !parsedRecords.length) {
      setImportFeedback({ error: errors.join(' '), success: '' });
      return;
    }

    const flaggedAlerts = parsedRecords
      .map((rec) => ({ rec, evalResult: evaluateFareReconciliation(state, rec) }))
      .filter((item) => item.evalResult.severity === 'Flagged')
      .map((item) => createNeutralVarianceAlert(item.rec, item.evalResult));

    updateStoreState((prev) => ({
      ...prev,
      reconciliation: [...parsedRecords, ...(prev.reconciliation || [])],
      alerts: [...flaggedAlerts, ...prev.alerts],
    }));

    setImportFeedback({
      error: errors.length ? `Skipped ${errors.length} row(s): ${errors[0]}` : '',
      success: `Imported ${parsedRecords.length} shift record(s) (${flaggedAlerts.length} flagged for review).`,
    });
    if (!errors.length) {
      setCsvText('');
    }
  };

  const updateRecordStatus = (recId, nextStatus) => {
    updateStoreState((prev) => ({
      ...prev,
      reconciliation: (prev.reconciliation || []).map((r) =>
        r.id === recId ? { ...r, status: nextStatus } : r
      ),
    }));
  };

  const manualFieldConfigs = [
    ['afcsCardTaps', 'AFCS Card Taps'],
    ['afcsRevenue', 'AFCS Revenue (₱)'],
    ['cashPassengers', 'Cash Pax Tally'],
    ['cashRemitted', 'Cash Remitted (₱)'],
    ['passengerCount', 'Headcount (3rd Source)'],
    ['studentCheckIns', 'Student Check-Ins'],
    ['afcsOfflineMins', 'AFCS Offline (min)'],
  ];

  return h(
    'div',
    { className: 'c' },
    // Header
    h(
      'div',
      { className: 'row', style: { justifyContent: 'space-between', marginBottom: 10 } },
      h(
        'h3',
        { style: { margin: 0, gap: 6 } },
        h(Icons.ShieldAlert, { size: 16, color: 'var(--brand-600)' }),
        h('span', null, 'Fare Reconciliation'),
        h(InfoTip, {
          title: 'Three-Way Fare Check',
          items: [
            'Compares AFCS Card Taps + PAO Cash vs. Headcount per shift.',
            'Detects long AFCS reader outages and tap mismatches.',
            'Flags are neutral signals to review — not proof of misconduct.',
          ],
        }),
        h('span', { className: 'tag' }, '3-WAY CHECK')
      ),
      h(
        'button',
        {
          className: showEntryDrawer ? '' : 'p',
          style: { padding: '5px 12px', fontSize: 12 },
          onClick: () => {
            setShowEntryDrawer(!showEntryDrawer);
            setImportFeedback({ error: '', success: '' });
          },
        },
        h(Icons.Upload, { size: 12 }),
        showEntryDrawer ? 'Close Drawer' : '+ Log Shift / CSV'
      )
    ),

    // 4-Column Compact Summary Strip
    h(
      'div',
      { className: 'recon-summary' },
      [
        ['Collections', `₱${totalRemitted.toLocaleString()}`],
        ['Open Flags', flaggedCount],
        ['Reader Signals', tamperSignalCount],
        ['Est. Gap', `₱${totalEstimatedGap.toLocaleString()}`],
      ].map(([label, value]) =>
        h(
          'div',
          { key: label, className: 'recon-stat' },
          h('span', { className: 'recon-stat-label' }, label),
          h('b', { className: 'recon-stat-val' }, value)
        )
      )
    ),

    // Collapsible Manual Entry / CSV Import Drawer
    showEntryDrawer &&
      h(
        'div',
        { className: 'recon-drawer' },
        h(
          'div',
          { className: 'row', style: { justifyContent: 'space-between', marginBottom: 10 } },
          h(
            'div',
            { className: 'seg', style: { width: 'auto' } },
            [
              ['manual', 'Manual Shift Entry'],
              ['csv', 'Import AFCS CSV'],
            ].map(([modeKey, modeLabel]) =>
              h(
                'button',
                {
                  key: modeKey,
                  type: 'button',
                  className: entryMode === modeKey ? 'p' : '',
                  onClick: () => {
                    setEntryMode(modeKey);
                    setImportFeedback({ error: '', success: '' });
                  },
                },
                modeLabel
              )
            )
          ),
          entryMode === 'manual' &&
            h(
              'div',
              { className: 'row' },
              h('span', { className: 'mu' }, 'Live Preview:'),
              h(Badge, { c: manualPreviewEval.col }, manualPreviewEval.label),
              manualPreviewEval.hasTamperSignal &&
                h(Badge, { c: 'er', icon: Icons.ShieldAlert }, 'Tamper Signal')
            )
        ),

        entryMode === 'manual'
          ? h(
              'form',
              { onSubmit: handleManualSubmit },
              h(
                'div',
                { className: 'recon-form-grid' },
                h(
                  'label',
                  null,
                  'Jeepney Unit',
                  h(
                    'select',
                    {
                      value: manualForm.vehicleId,
                      onChange: (e) =>
                        setManualForm({ ...manualForm, vehicleId: e.target.value }),
                    },
                    state.vehicles.map((v) =>
                      h('option', { key: v.id, value: v.id }, v.unit)
                    )
                  )
                ),
                h(
                  'label',
                  null,
                  'Shift Window',
                  h('input', {
                    type: 'text',
                    value: manualForm.shift,
                    onChange: (e) =>
                      setManualForm({ ...manualForm, shift: e.target.value }),
                    placeholder: 'e.g. PM Peak (16:00–20:00)',
                  })
                ),
                manualFieldConfigs.map(([fieldKey, fieldLabel]) =>
                  h(
                    'label',
                    { key: fieldKey },
                    fieldLabel,
                    h('input', {
                      type: 'number',
                      min: 0,
                      value: manualForm[fieldKey],
                      onChange: (e) =>
                        setManualForm({
                          ...manualForm,
                          [fieldKey]: e.target.value === '' ? 0 : +e.target.value,
                        }),
                    })
                  )
                )
              ),
              h(
                'div',
                { className: 'row', style: { marginTop: 10, justifyContent: 'space-between' } },
                h(
                  'div',
                  { className: 'row', style: { gap: 6 } },
                  h(Badge, { c: manualPreviewEval.col }, manualPreviewEval.label),
                  h(
                    'span',
                    { className: 'mu' },
                    `${manualPreviewEval.passengerVariance >= 0 ? '+' : ''}${manualPreviewEval.passengerVariance} pax · Est. ₱${manualPreviewEval.estimatedGapPhp}`
                  ),
                  manualPreviewEval.reasons.length > 0 &&
                    h(InfoTip, {
                      title: 'Preview Signals',
                      items: manualPreviewEval.reasons,
                    })
                ),
                h('button', { type: 'submit', className: 'p' }, 'Save Shift Tally')
              )
            )
          : h(
              'div',
              null,
              h(
                'div',
                { className: 'row', style: { marginBottom: 8 } },
                h('input', {
                  type: 'file',
                  accept: '.csv,text/csv',
                  onChange: handleCsvFileSelect,
                  'aria-label': 'Upload AFCS CSV file',
                }),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => {
                      setCsvText(SAMPLE_RECONCILIATION_CSV);
                      setImportFeedback({
                        error: '',
                        success: 'Loaded 3 sample AFCS + PAO shift rows.',
                      });
                    },
                  },
                  'Load Sample CSV'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'p',
                    onClick: handleCsvImport,
                  },
                  h(Icons.Upload, { size: 12 }),
                  'Import & Reconcile'
                )
              ),
              h('textarea', {
                rows: 4,
                value: csvText,
                onChange: (e) => setCsvText(e.target.value),
                placeholder:
                  'unit,shift,afcs_taps,afcs_revenue,cash_pax,cash_remitted,passenger_count,student_checkins,afcs_offline_mins',
                style: { width: '100%', fontFamily: 'monospace', fontSize: 11.5 },
              })
            ),

        importFeedback.error &&
          h(
            'div',
            { style: { color: 'var(--er-tx)', fontSize: 12, marginTop: 8, fontWeight: 600 } },
            importFeedback.error
          ),
        importFeedback.success &&
          h(
            'div',
            { style: { color: 'var(--ok-tx)', fontSize: 12, marginTop: 8, fontWeight: 600 } },
            importFeedback.success
          )
      ),

    // Severity Filter Chips
    h(
      'div',
      { className: 'recon-chip-row' },
      [
        ['all', `All (${evaluatedRecords.length})`],
        ['Flagged', `Flagged (${countBySeverity('Flagged')})`],
        ['Review', `Check Recommended (${countBySeverity('Review')})`],
        ['Matched', `Matched (${countBySeverity('Matched')})`],
      ].map(([key, label]) =>
        h(
          'button',
          {
            key,
            className: severityFilter === key ? 'p' : '',
            onClick: () => setSeverityFilter(key),
          },
          label
        )
      )
    ),

    // Reconciliation Table
    h(
      'div',
      { className: 'recon-table-wrap' },
      h(
        'table',
        null,
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            ['Unit', 'Card', 'Cash', 'Headcount', 'Status', 'Actions'].map((colHeader) =>
              h('th', { key: colHeader }, colHeader)
            )
          )
        ),
        h(
          'tbody',
          null,
          filteredRecords.length
            ? filteredRecords.map(({ rec, eval: ev }) => {
                const route = getRouteById(state, rec.routeId);
                const isCleared = rec.status === 'Cleared';
                return h(
                  'tr',
                  { key: rec.id },
                  // Unit & Shift
                  h(
                    'td',
                    null,
                    h(
                      'a',
                      {
                        href: '#',
                        style: { fontWeight: 700, color: 'var(--brand-700)' },
                        onClick: (e) => {
                          e.preventDefault();
                          if (onSelectVehicle && rec.vehicleId) {
                            onSelectVehicle(rec.vehicleId);
                          }
                        },
                      },
                      rec.unit
                    ),
                    h(
                      'div',
                      { className: 'mu', style: { fontSize: 11 } },
                      `${route ? route.name : 'Route'} · ${rec.shift}`
                    ),
                    h(
                      'div',
                      { className: 'mu', style: { fontSize: 10.5 } },
                      `${rec.source} · ${formatTimeAgo(rec.at)}`
                    )
                  ),

                  // AFCS Card
                  h(
                    'td',
                    null,
                    h('b', null, `${rec.afcsCardTaps} taps`),
                    h('div', { className: 'mu', style: { fontSize: 11 } }, `₱${rec.afcsRevenue}`),
                    rec.afcsOfflineMins > 0 &&
                      h(
                        'div',
                        { style: { marginTop: 3 } },
                        h(
                          Badge,
                          { c: rec.afcsOfflineMins >= RECONCILIATION_RULES.afcsOfflineFlagMin ? 'er' : 'wa' },
                          `Offline ${rec.afcsOfflineMins}m`
                        )
                      )
                  ),

                  // PAO Cash Tally
                  h(
                    'td',
                    null,
                    h('b', null, `${rec.cashPassengers} pax`),
                    h(
                      'div',
                      { className: 'mu', style: { fontSize: 11 } },
                      `₱${rec.cashRemitted} / ₱${ev.expectedCash}`
                    )
                  ),

                  // Headcount (3rd Source)
                  h(
                    'td',
                    null,
                    h('b', null, `${rec.passengerCount} pax`),
                    h(
                      'div',
                      { className: 'mu', style: { fontSize: 11 } },
                      `${rec.studentCheckIns} student taps`
                    )
                  ),

                  // Status & On-Demand InfoTip
                  h(
                    'td',
                    null,
                    h(
                      'div',
                      { className: 'row', style: { gap: 4, flexWrap: 'wrap' } },
                      h(Badge, { c: isCleared ? 'ok' : ev.col }, isCleared ? 'Cleared' : ev.label),
                      ev.hasTamperSignal &&
                        !isCleared &&
                        h(Badge, { c: 'er', icon: Icons.ShieldAlert }, 'Tamper'),
                      ev.reasons.length > 0 &&
                        h(InfoTip, {
                          title: `${rec.unit} Signals`,
                          items: ev.reasons,
                          align: 'right',
                        })
                    ),
                    h(
                      'div',
                      { className: 'mu', style: { fontSize: 11, marginTop: 4 } },
                      `${ev.passengerVariance >= 0 ? '+' : ''}${ev.passengerVariance} pax · ₱${ev.estimatedGapPhp} gap`
                    )
                  ),

                  // Review & Actions
                  h(
                    'td',
                    null,
                    h(
                      'div',
                      { style: { marginBottom: 4 } },
                      h(
                        Badge,
                        { c: isCleared ? 'ok' : rec.status === 'Under Review' ? 'pr' : 'gr' },
                        rec.status
                      )
                    ),
                    h(
                      'div',
                      { className: 'row', style: { gap: 4 } },
                      rec.status !== 'Under Review' &&
                        !isCleared &&
                        h(
                          'button',
                          {
                            style: { padding: '3px 7px', fontSize: 11 },
                            onClick: () => updateRecordStatus(rec.id, 'Under Review'),
                          },
                          'Review'
                        ),
                      !isCleared &&
                        h(
                          'button',
                          {
                            style: { padding: '3px 7px', fontSize: 11 },
                            onClick: () => updateRecordStatus(rec.id, 'Cleared'),
                          },
                          'Clear'
                        ),
                      ev.severity === 'Flagged' &&
                        !isCleared &&
                        h(
                          'button',
                          {
                            style: {
                              padding: '3px 7px',
                              fontSize: 11,
                              color: 'var(--er-tx)',
                              background: 'var(--er-bg)',
                              border: '1px solid var(--er-border)',
                            },
                            onClick: () => {
                              updateStoreState((prev) => ({
                                ...prev,
                                alerts: [createNeutralVarianceAlert(rec, ev), ...prev.alerts],
                              }));
                              updateRecordStatus(rec.id, 'Under Review');
                            },
                          },
                          'Alert'
                        )
                    )
                  )
                );
              })
            : h(
                'tr',
                null,
                h(
                  'td',
                  { colSpan: 6, className: 'mu', style: { textAlign: 'center', padding: 14 } },
                  'No reconciliation records match the selected filter.'
                )
              )
        )
      )
    )
  );
}

/**
 * Cooperative Operations Management Dashboard
 */
function Coop() {
  const state = useStoreState();

  const [activeSection, setActiveSection] = useState('ops');
  const [routeFilter, setRouteFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [showTraffic, setShowTraffic] = useState(true);
  const [showCommuters, setShowCommuters] = useState(true);
  const [showDemand, setShowDemand] = useState(true);

  // New route creation state
  const [newRoute, setNewRoute] = useState({ name: '', from: '', to: '' });
  const [routeErrorMessage, setRouteErrorMessage] = useState('');

  // Diagnostic calculations for fleet overview KPIs
  const vehicleDiagnostics = state.vehicles.map((v) => ({
    vehicle: v,
    info: getVehicleStatusInfo(v),
  }));

  const countVehicles = (predicate) =>
    vehicleDiagnostics.filter(predicate).length;

  const filteredVehicles = state.vehicles.filter((v) => {
    const matchesRoute = routeFilter === 'all' || v.routeId === routeFilter;
    const vInfo = getVehicleStatusInfo(v);
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'stale' ? vInfo.stale : vInfo.label === statusFilter);
    return matchesRoute && matchesStatus;
  });

  const updateVehicleData = (vehicleId, patch) => {
    updateStoreState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, ...patch } : v
      ),
    }));
  };

  const triggerAlert = (alertData) => {
    const newAlert = {
      id: 'a' + getCurrentTimestamp(),
      at: getCurrentTimestamp(),
      status: 'Open',
      sev: 'High',
      ...alertData,
    };
    updateStoreState((prev) => ({
      ...prev,
      alerts: [newAlert, ...prev.alerts],
    }));
  };

  const inspectedVehicle = state.vehicles.find((v) => v.id === selectedVehicleId);
  const onRouteCount = countVehicles(
    (o) => !o.info.stale && o.vehicle.status === 'On Route'
  );
  const openAlertsCount = state.alerts.filter((a) => a.status !== 'Resolved').length;
  const highDemandHotspots = state.demand.filter((d) => d.level === 'High');
  const openFareFlags = (state.reconciliation || []).filter(
    (rec) =>
      rec.status !== 'Cleared' &&
      evaluateFareReconciliation(state, rec).severity === 'Flagged'
  ).length;

  const hideMap = state.cosplit === 'info' || state.second;
  const hideSide = state.cosplit === 'map';
  const opsGridModifier = hideMap ? ' nomap' : hideSide ? ' maponly' : '';

  const kpiItems = [
    {
      key: 'active',
      label: 'Active Units',
      value: `${onRouteCount} / ${state.vehicles.length}`,
      icon: Icons.Bus,
      targetTab: 'fleet',
      toneClass: '',
    },
    {
      key: 'alerts',
      label: 'Open Alerts',
      value: openAlertsCount,
      icon: Icons.AlertTriangle,
      targetTab: 'ops',
      toneClass: openAlertsCount > 0 ? ' is-warn' : '',
    },
    {
      key: 'flags',
      label: 'Fare Review Flags',
      value: openFareFlags,
      icon: Icons.ShieldAlert,
      targetTab: 'recon',
      toneClass: openFareFlags > 0 ? ' is-alert' : '',
    },
    {
      key: 'demand',
      label: 'High-Demand Stops',
      value: highDemandHotspots.length,
      icon: Icons.Users,
      targetTab: 'ops',
      toneClass: highDemandHotspots.length > 0 ? ' is-warn' : '',
    },
  ];

  const navTabs = [
    { id: 'ops', label: 'Live Operations', badge: null },
    { id: 'fleet', label: 'Fleet & Routes', badge: state.vehicles.length, tone: 'neutral' },
    {
      id: 'recon',
      label: 'Fare Reconciliation',
      badge: openFareFlags > 0 ? openFareFlags : null,
      tone: 'alert',
    },
    { id: 'settings', label: 'Settings & Reports', badge: null },
    { id: 'info', label: 'Guide', icon: Icons.Info, badge: null },
  ];

  return h(
    'div',
    { className: 'in coop coop-shell' },

    // 1. 4 High-Signal Clickable Executive KPIs
    h(
      'div',
      { className: 'coop-kpis' },
      kpiItems.map((item) =>
        h(
          'button',
          {
            key: item.key,
            type: 'button',
            className: `coop-kpi-card${item.toneClass}`,
            onClick: () => setActiveSection(item.targetTab),
          },
          h(
            'div',
            { className: 'coop-kpi-top' },
            h('b', null, item.value),
            h(item.icon, { size: 16, color: 'var(--brand-600)' })
          ),
          h('span', { className: 'coop-kpi-label' }, item.label)
        )
      )
    ),

    // 2. Clean 4-Tab Workspace Navigation
    h(
      'div',
      { className: 'coop-tabs', role: 'tablist', 'aria-label': 'Cooperative sections' },
      navTabs.map((tab) =>
        h(
          'button',
          {
            key: tab.id,
            type: 'button',
            role: 'tab',
            'aria-selected': activeSection === tab.id,
            className: activeSection === tab.id ? 'p' : '',
            onClick: () => setActiveSection(tab.id),
          },
          tab.icon && h(tab.icon, { size: 13 }),
          tab.label,
          tab.badge != null &&
            h(
              'span',
              { className: `tab-badge ${tab.tone === 'alert' ? 'is-alert' : ''}` },
              tab.badge
            )
        )
      )
    ),

    // Tab 1: Live Operations (Map + Alerts + Demand Hotspots)
    activeSection === 'ops' &&
      h(
        'div',
        { className: `coop-ops-grid${opsGridModifier}` },
        // Left Main Column: Interactive Fleet Map
        !hideMap &&
          h(
            'div',
            { className: 'c coop-main' },
            h(
              'div',
              { className: 'row', style: { justifyContent: 'space-between', marginBottom: 10 } },
              h(
                'div',
                { className: 'row' },
                h(
                  'select',
                  {
                    value: routeFilter,
                    onChange: (e) => setRouteFilter(e.target.value),
                    'aria-label': 'Route filter',
                    style: { fontWeight: 600 },
                  },
                  h('option', { value: 'all' }, 'All Routes'),
                  state.routes.map((r) => h('option', { key: r.id, value: r.id }, r.name))
                ),
                h(
                  'select',
                  {
                    value: statusFilter,
                    onChange: (e) => setStatusFilter(e.target.value),
                    'aria-label': 'Status filter',
                    style: { fontWeight: 600 },
                  },
                  ['all', 'On Route', 'At Terminal', 'Out of Service', 'stale'].map((status) =>
                    h(
                      'option',
                      { key: status, value: status },
                      status === 'all'
                        ? 'All Statuses'
                        : status === 'stale'
                        ? 'Stale Telemetry'
                        : status
                    )
                  )
                )
              ),
              h(
                'div',
                { className: 'row' },
                h(
                  'label',
                  { style: { fontSize: 11.5, cursor: 'pointer' } },
                  h('input', {
                    type: 'checkbox',
                    checked: showTraffic,
                    onChange: (e) => setShowTraffic(e.target.checked),
                  }),
                  ' Traffic'
                ),
                h(
                  'label',
                  { style: { fontSize: 11.5, cursor: 'pointer' } },
                  h('input', {
                    type: 'checkbox',
                    checked: showCommuters,
                    onChange: (e) => setShowCommuters(e.target.checked),
                  }),
                  ' Commuters'
                ),
                h(
                  'label',
                  { style: { fontSize: 11.5, cursor: 'pointer' } },
                  h('input', {
                    type: 'checkbox',
                    checked: showDemand,
                    onChange: (e) => setShowDemand(e.target.checked),
                  }),
                  ' Demand'
                )
              )
            ),
            h(MapView, {
              routes:
                routeFilter === 'all'
                  ? state.routes
                  : state.routes.filter((r) => r.id === routeFilter),
              vs: filteredVehicles,
              sel: selectedVehicleId,
              onSel: setSelectedVehicleId,
              hot: showDemand ? state.demand : [],
              traf: showTraffic,
              comm: showCommuters,
            }),
            h(Legend),
            inspectedVehicle &&
              h(
                'div',
                { style: { marginTop: 10 } },
                h(VCard, { v: inspectedVehicle, onSel: () => setSelectedVehicleId(null) })
              )
          ),

        // Right Side Column: Operational Alerts & Demand Hotspots
        !hideSide &&
          h(
            'div',
            { className: 'coop-side' },
            // Operational Fleet Alerts
            h(
              'div',
              { className: 'c' },
              h(
                'h3',
                null,
                h('span', null, 'Operational Fleet Alerts'),
                h('span', { className: 'tag' }, `${openAlertsCount} Open`)
              ),
              state.alerts.length
                ? h(
                    'div',
                    { className: 'coop-scroll-list' },
                    state.alerts.map((alertItem) =>
                      h(
                        'div',
                        {
                          key: alertItem.id,
                          className: 'row',
                          style: {
                            padding: '8px 10px',
                            background: 'var(--surface-subtle)',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-subtle)',
                          },
                        },
                        h(
                          Badge,
                          {
                            c:
                              alertItem.status === 'Open'
                                ? getLevelColorClass(alertItem.sev)
                                : 'ok',
                          },
                          alertItem.status
                        ),
                        h(
                          'span',
                          { style: { flex: 1, fontWeight: 600, color: 'var(--tx-primary)', fontSize: 12 } },
                          `${alertItem.msg} `,
                          h(
                            'small',
                            { style: { color: 'var(--tx-muted)', fontWeight: 400 } },
                            `(${formatTimeAgo(alertItem.at)})`
                          )
                        ),
                        alertItem.status === 'Open' &&
                          h(
                            'button',
                            {
                              style: { padding: '3px 8px', fontSize: 11 },
                              onClick: () =>
                                updateStoreState((prev) => ({
                                  ...prev,
                                  alerts: prev.alerts.map((a) =>
                                    a.id === alertItem.id
                                      ? { ...a, status: 'Acknowledged' }
                                      : a
                                  ),
                                })),
                            },
                            'Acknowledge'
                          ),
                        alertItem.status !== 'Resolved' &&
                          h(
                            'button',
                            {
                              style: { padding: '3px 8px', fontSize: 11 },
                              onClick: () =>
                                updateStoreState((prev) => ({
                                  ...prev,
                                  alerts: prev.alerts.map((a) =>
                                    a.id === alertItem.id
                                      ? { ...a, status: 'Resolved' }
                                      : a
                                  ),
                                })),
                            },
                            'Resolve'
                          )
                      )
                    )
                  )
                : h('div', { className: 'mu' }, 'No active alerts. The fleet is operating smoothly.')
            ),

            // Passenger Demand Hotspots
            h(
              'div',
              { className: 'c' },
              h(
                'h3',
                null,
                h(
                  'span',
                  { className: 'row', style: { gap: 6 } },
                  'Demand Hotspots',
                  h(InfoTip, {
                    title: 'Dispatch Advisories',
                    text: 'High-demand stops show active units on route and idle units at terminal.',
                  })
                ),
                h('span', { className: 'tag' }, `${state.demand.length} Stops`)
              ),
              h(
                'div',
                { style: { display: 'grid', gap: 6 } },
                state.demand.slice(0, 6).map((hotspot) => {
                  const route = getRouteById(state, hotspot.routeId);
                  return h(
                    'div',
                    { key: hotspot.id, className: 'row', style: { padding: '4px 0' } },
                    h(Badge, { c: getLevelColorClass(hotspot.level) }, hotspot.level),
                    h(
                      'span',
                      { style: { flex: 1, color: 'var(--tx-primary)', fontWeight: 600 } },
                      `${hotspot.loc} `
                    ),
                    h('span', { style: { color: 'var(--brand-700)', fontWeight: 700 } }, `${hotspot.count} waiting`),
                    h(
                      'span',
                      { className: 'mu' },
                      `· ${route?.name || '—'}`
                    )
                  );
                })
              ),
              highDemandHotspots.length > 0 &&
                h(
                  'div',
                  { className: 'guide-pills', style: { marginTop: 8 } },
                  highDemandHotspots.map((hotspot) => {
                    const activeUnits = state.vehicles.filter(
                      (v) =>
                        v.routeId === hotspot.routeId &&
                        v.status === 'On Route' &&
                        !getVehicleStatusInfo(v).stale
                    ).length;
                    const terminalUnits = state.vehicles.filter(
                      (v) =>
                        v.routeId === hotspot.routeId && v.status === 'At Terminal'
                    ).length;

                    return h(
                      Badge,
                      { key: hotspot.id, c: 'wa' },
                      `${hotspot.loc} · ${activeUnits} active, ${terminalUnits} idle`
                    );
                  })
                )
            )
          )
      ),

    // Tab 2: Fleet & Routes (Full-width tables)
    activeSection === 'fleet' &&
      h(
        'div',
        { className: 'coop-stack' },
        // Vehicles Fleet Management Table
        h(
          'div',
          { className: 'c', style: { overflowX: 'auto' } },
          h(
            'div',
            { className: 'row', style: { justifyContent: 'space-between', marginBottom: 8 } },
            h(
              'h3',
              { style: { margin: 0 } },
              h('span', null, 'Fleet Unit Management'),
              h('span', { className: 'tag' }, `${filteredVehicles.length} Units`)
            ),
            h(
              'div',
              { className: 'row' },
              h(
                'select',
                {
                  value: routeFilter,
                  onChange: (e) => setRouteFilter(e.target.value),
                  'aria-label': 'Fleet route filter',
                },
                h('option', { value: 'all' }, 'All Routes'),
                state.routes.map((r) => h('option', { key: r.id, value: r.id }, r.name))
              ),
              h(
                'button',
                {
                  className: 'p',
                  style: { padding: '5px 12px', fontSize: 12 },
                  onClick: () =>
                    updateStoreState((prev) => ({
                      ...prev,
                      vehicles: [
                        ...prev.vehicles,
                        {
                          id: 'v' + getCurrentTimestamp(),
                          unit: 'JP-' + (100 + prev.vehicles.length + 1),
                          desc: 'Modernized Jeepney',
                          routeId: prev.routes[0].id,
                          status: 'At Terminal',
                          p: 0,
                          dir: 1,
                          lastAt: getCurrentTimestamp(),
                          avail: 33,
                          total: 33,
                          seatSrc: 'Manually reported',
                          mute: false,
                        },
                      ],
                    })),
                },
                '+ Add Unit'
              )
            )
          ),
          h(
            'table',
            null,
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                ['Unit', 'Route Assignment', 'Operational Status', 'Seat Occupancy', 'Last GPS Ping', 'Actions'].map((headerText) =>
                  h('th', { key: headerText }, headerText)
                )
              )
            ),
            h(
              'tbody',
              null,
              filteredVehicles.map((vehicle) => {
                const vInfo = getVehicleStatusInfo(vehicle);
                const avail = vehicle.avail;
                const total = vehicle.total || 33;
                const occRatio = avail == null ? 0 : Math.max(0, total - avail) / total;

                return h(
                  'tr',
                  { key: vehicle.id },
                  h(
                    'td',
                    null,
                    h(
                      'a',
                      {
                        href: '#',
                        style: { fontWeight: 700, color: 'var(--brand-700)' },
                        onClick: (e) => {
                          e.preventDefault();
                          setSelectedVehicleId(vehicle.id);
                          setActiveSection('ops');
                        },
                      },
                      vehicle.unit
                    ),
                    h('div', { style: { marginTop: 2 } }, h(Badge, { c: vInfo.col }, vInfo.label))
                  ),
                  h(
                    'td',
                    null,
                    h(
                      'select',
                      {
                        value: vehicle.routeId,
                        onChange: (e) =>
                          updateVehicleData(vehicle.id, { routeId: e.target.value }),
                        'aria-label': `Route for ${vehicle.unit}`,
                      },
                      state.routes.map((r) =>
                        h('option', { key: r.id, value: r.id }, r.name)
                      )
                    )
                  ),
                  h(
                    'td',
                    null,
                    h(
                      'select',
                      {
                        value: vehicle.status,
                        onChange: (e) => {
                          updateVehicleData(vehicle.id, { status: e.target.value });
                          if (e.target.value === 'Out of Service') {
                            triggerAlert({
                              type: 'Out of Service',
                              vehicleId: vehicle.id,
                              msg: `${vehicle.unit} marked Out of Service.`,
                            });
                          }
                        },
                        'aria-label': `Status for ${vehicle.unit}`,
                      },
                      ['On Route', 'At Terminal', 'Out of Service'].map((status) =>
                        h('option', { key: status }, status)
                      )
                    )
                  ),
                  h(
                    'td',
                    null,
                    h(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                      h('input', {
                        type: 'number',
                        min: 0,
                        max: vehicle.total,
                        placeholder: '?',
                        value: vehicle.avail ?? '',
                        onChange: (e) =>
                          updateVehicleData(vehicle.id, {
                            avail:
                              e.target.value === ''
                                ? null
                                : Math.max(
                                    0,
                                    Math.min(vehicle.total, +e.target.value)
                                  ),
                            seatSrc:
                              e.target.value === ''
                                ? 'Unknown'
                                : 'Manually reported',
                          }),
                        'aria-label': `Seats for ${vehicle.unit}`,
                      }),
                      h('span', { style: { color: 'var(--tx-muted)', fontSize: 11 } }, `/${total}`)
                    ),
                    avail != null &&
                      h(
                        'div',
                        {
                          style: {
                            height: 4,
                            width: 70,
                            background: '#e2e8f0',
                            borderRadius: 99,
                            marginTop: 4,
                            overflow: 'hidden',
                          },
                        },
                        h('i', {
                          style: {
                            display: 'block',
                            height: '100%',
                            width: `${occRatio * 100}%`,
                            background:
                              avail === 0
                                ? 'var(--er-primary)'
                                : avail <= 8
                                ? 'var(--wa-primary)'
                                : 'var(--ok-primary)',
                          },
                        })
                      )
                  ),
                  h('td', { style: { color: 'var(--tx-muted)' } }, formatTimeAgo(vehicle.lastAt)),
                  h(
                    'td',
                    null,
                    h(
                      'button',
                      {
                        style: {
                          padding: '3px 8px',
                          fontSize: 11,
                          color: 'var(--er-primary)',
                          background: 'var(--er-bg)',
                          border: '1px solid var(--er-border)',
                          borderRadius: 'var(--radius-sm)',
                        },
                        onClick: () => {
                          updateVehicleData(vehicle.id, { status: 'Out of Service' });
                          triggerAlert({
                            type: 'Breakdown',
                            vehicleId: vehicle.id,
                            msg: `${vehicle.unit} reported a breakdown.`,
                          });
                        },
                      },
                      'Breakdown'
                    ),
                    ' ',
                    h(
                      'button',
                      {
                        className: 'x',
                        style: { padding: '3px 8px', fontSize: 11, borderRadius: 'var(--radius-sm)' },
                        onClick: () => {
                          if (confirm(`Delete ${vehicle.unit}?`)) {
                            updateStoreState((prev) => ({
                              ...prev,
                              vehicles: prev.vehicles.filter((y) => y.id !== vehicle.id),
                            }));
                          }
                        },
                      },
                      'Delete'
                    )
                  )
                );
              })
            )
          )
        ),

        // Route Network Manager Card
        h(
          'div',
          { className: 'c' },
          h(
            'h3',
            null,
            h('span', null, 'Route Network Manager'),
            h('span', { className: 'tag' }, `${state.routes.length} Routes`)
          ),
          h(
            'div',
            { style: { display: 'grid', gap: 8 } },
            state.routes.map((route) => {
              const assignedUnitCount = state.vehicles.filter(
                (v) => v.routeId === route.id
              ).length;

              return h(
                'div',
                {
                  key: route.id,
                  className: 'row',
                  style: {
                    padding: '8px 12px',
                    background: 'var(--surface-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  },
                },
                h(
                  'span',
                  { style: { flex: 1, fontWeight: 600, color: 'var(--tx-primary)' } },
                  `${route.name}: ${route.from} → ${route.to} `,
                  h('span', { style: { color: 'var(--tx-muted)', fontWeight: 400, fontSize: 11.5 } }, `(${assignedUnitCount} units assigned)`)
                ),
                h(
                  'button',
                  {
                    style: { padding: '3px 9px', fontSize: 11 },
                    onClick: () => {
                      const newName = prompt('Route name', route.name);
                      if (newName && newName.trim()) {
                        updateStoreState((prev) => ({
                          ...prev,
                          routes: prev.routes.map((r) =>
                            r.id === route.id ? { ...r, name: newName.trim() } : r
                          ),
                        }));
                      }
                    },
                  },
                  'Rename'
                ),
                h(
                  'button',
                  {
                    style: { padding: '3px 9px', fontSize: 11 },
                    onClick: () =>
                      updateStoreState((prev) => ({
                        ...prev,
                        routes: prev.routes.map((r) =>
                          r.id === route.id ? { ...r, active: !r.active } : r
                        ),
                      })),
                  },
                  route.active ? 'Deactivate' : 'Activate'
                )
              );
            })
          ),
          h(
            'div',
            { className: 'row', style: { marginTop: 10 } },
            ['name', 'from', 'to'].map((fieldKey) =>
              h('input', {
                key: fieldKey,
                placeholder:
                  fieldKey === 'name'
                    ? 'New route name'
                    : fieldKey === 'from'
                    ? 'Origin terminal'
                    : 'Destination',
                value: newRoute[fieldKey],
                onChange: (e) =>
                  setNewRoute({ ...newRoute, [fieldKey]: e.target.value }),
                style: { width: 150, padding: '6px 10px' },
              })
            ),
            h(
              'button',
              {
                className: 'p',
                style: { padding: '6px 12px' },
                onClick: () => {
                  if (
                    !newRoute.name.trim() ||
                    !newRoute.from.trim() ||
                    !newRoute.to.trim()
                  ) {
                    return setRouteErrorMessage('Enter a name, origin and destination.');
                  }
                  setRouteErrorMessage('');
                  const randomY = 10 + Math.random() * 45;

                  updateStoreState((prev) => ({
                    ...prev,
                    routes: [
                      ...prev.routes,
                      {
                        id: 'r' + getCurrentTimestamp(),
                        name: newRoute.name.trim(),
                        from: newRoute.from.trim(),
                        to: newRoute.to.trim(),
                        pts: [
                          [10, randomY],
                          [50, randomY + 8],
                          [90, randomY],
                        ],
                        pick: formatPickupPoints([
                          [newRoute.from.trim(), 0],
                          [newRoute.to.trim(), 1],
                        ]),
                        active: true,
                      },
                    ],
                  }));
                  setNewRoute({ name: '', from: '', to: '' });
                },
              },
              'Add Route'
            )
          ),
          routeErrorMessage &&
            h('div', { style: { color: 'var(--er-primary)', marginTop: 4 } }, routeErrorMessage)
        )
      ),

    // Tab 3: Three-Way Fare Reconciliation (Full Width)
    activeSection === 'recon' &&
      h(
        'div',
        { className: 'coop-stack' },
        h(FareReconciliationPanel, {
          onSelectVehicle: (vid) => {
            setSelectedVehicleId(vid);
            setActiveSection('ops');
          },
        })
      ),

    // Tab 4: Settings & Reports (Clean 2-Column Grid)
    activeSection === 'settings' &&
      h(
        'div',
        { className: 'coop-two-col' },
        h(FareSettings),
        h(EtaCard),
        h(
          'div',
          { className: 'c' },
          h(
            'h3',
            null,
            h('span', null, 'PAO Ground Officer Reports'),
            h('span', { className: 'tag' }, 'FIELD DISPATCH')
          ),
          state.obs.length
            ? state.obs.slice(0, 6).map((observation) =>
                h(
                  'div',
                  {
                    key: observation.id,
                    className: 'mu',
                    style: {
                      padding: '6px 0',
                      borderBottom: '1px solid var(--border-subtle)',
                      color: 'var(--tx-secondary)',
                    },
                  },
                  `• ${observation.type} at ${observation.loc} (${observation.sev}) · Reported ${formatTimeAgo(
                    observation.at
                  )}`
                )
              )
            : h('div', { className: 'mu' }, 'No field observations reported yet.')
        ),
        h(CoSplit)
      ),

    // Tab 5: Guide (On-Demand System Reference)
    activeSection === 'info' &&
      h(
        'div',
        { className: 'coop-two-col' },
        h(
          'div',
          { className: 'c' },
          h(
            'h3',
            null,
            h('span', null, 'Three-Way Fare Check'),
            h('span', { className: 'tag' }, 'HOW IT WORKS')
          ),
          h(
            'div',
            { className: 'mu', style: { marginBottom: 10, color: 'var(--tx-secondary)' } },
            'Cross-checks AFCS Card Taps + PAO Cash Tally against an independent Passenger / Student Headcount per shift.'
          ),
          h(
            'div',
            { className: 'guide-pills' },
            h(Badge, { c: 'pr' }, '1. AFCS Card Taps'),
            h(Badge, { c: 'pr' }, '2. PAO Cash Tally'),
            h(Badge, { c: 'pr' }, '3. Headcount'),
            h(Badge, { c: 'wa' }, 'Pax Warn: ≥8%'),
            h(Badge, { c: 'er' }, 'Pax Flag: ≥15% or 10+'),
            h(Badge, { c: 'wa' }, 'Cash Warn: ≥10%'),
            h(Badge, { c: 'er' }, 'Cash Flag: ≥18%'),
            h(Badge, { c: 'er' }, 'AFCS Offline: ≥20m')
          )
        ),
        h(
          'div',
          { className: 'c' },
          h(
            'h3',
            null,
            h('span', null, 'Neutral Review Policy'),
            h('span', { className: 'tag' }, 'FAIR AUDIT')
          ),
          h(
            'div',
            { className: 'mu', style: { color: 'var(--tx-secondary)', lineHeight: 1.55 } },
            'Flags act like a check-engine light for managers—highlighting unusual gaps or reader downtime for a quick operational check, never proving misconduct.'
          )
        ),
        h(
          'div',
          { className: 'c' },
          h(
            'h3',
            null,
            h('span', null, 'Shortcuts & Demo Tools'),
            h('span', { className: 'tag' }, 'PROTOTYPE')
          ),
          h(
            'div',
            { style: { display: 'grid', gap: 6 }, className: 'mu' },
            h('div', null, h('b', { style: { color: 'var(--tx-primary)' } }, 'Ctrl + Shift + D: '), 'Hide top prototype bar for full-screen / DevTools testing.'),
            h('div', null, h('b', { style: { color: 'var(--tx-primary)' } }, 'Demo Controls: '), 'Trigger live fare variance, breakdowns, or demand surges.'),
            h('div', null, h('b', { style: { color: 'var(--tx-primary)' } }, '#map: '), 'Open second-screen live fleet map in another tab.')
          )
        )
      )
  );
}

window.WaitLessViews = {
  ...(window.WaitLessViews || {}),
  CoSplit,
  SecondScreen,
  CoopMapScreen,
  FareReconciliationPanel,
  Coop,
};
