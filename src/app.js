/**
 * WaitLess Prototype - Modern Application Shell & Demo Controller
 *
 * Implements:
 * - High-end header with live telemetry heartbeat indicator
 * - Simulation Scenario Cockpit with one-tap preset triggers
 * - Multi-view layout switcher (All Views, Commuter, Cooperative, PAO)
 * - Device frames toggle (Apple-grade iPhone & Studio Display chassis vs clean grid)
 */

// Display view configurations: [key, label, activeViewsList]
const DISPLAY_MODES = [
  ['all', 'All Views', ['c', 'o', 'p']],
  ['c', 'Commuter Only', ['c']],
  ['o', 'Cooperative Only', ['o']],
  ['p', 'PAO Only', ['p']],
  ['co', 'Commuter + Cooperative', ['c', 'o']],
  ['cp', 'Commuter + PAO', ['c', 'p']],
  ['op', 'Cooperative + PAO', ['o', 'p']],
];
const MODES = DISPLAY_MODES; // Backward-compatible alias

const VIEW_TITLES = {
  c: 'Commuter App',
  o: 'Cooperative Dashboard',
  p: 'PAO Mobile Dashboard',
};
const TITLE = VIEW_TITLES; // Backward-compatible alias

const VIEW_COMPONENTS = {
  c: Commuter,
  o: Coop,
  p: PAO,
};
const COMP = VIEW_COMPONENTS; // Backward-compatible alias

/**
 * Modern Simulation Scenario Cockpit (collapsible drawer)
 */
function DemoControls({ onClose, onToggleFullView, onNotify } = {}) {
  const state = useStoreState();
  const hasDeviceFrames = state.phone === true;
  const [lastFeedback, setLastFeedback] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    if (!confirmAction) return;
    const timer = setTimeout(() => setConfirmAction(null), 4000);
    return () => clearTimeout(timer);
  }, [confirmAction]);

  const notify = (msg) => {
    setLastFeedback(msg);
    if (onNotify) onNotify(msg);
  };

  const renderActionButton = (label, icon, onClickFn, isDanger = false) =>
    h(
      'button',
      {
        type: 'button',
        className: isDanger ? 'x' : '',
        onClick: onClickFn,
      },
      icon && h(icon, { size: 12 }),
      label
    );

  return h(
    'div',
    { className: 'demo-cockpit' },
    // Row 1: Scenarios
    h(
      'div',
      { className: 'demo-group' },
      h('span', { className: 'demo-group-label' }, 'Scenarios'),
      h(
        'div',
        { className: 'demo-cockpit-pills' },
        // Simulate Three-Way Fare Variance / Tamper Signal
        renderActionButton(
          'Simulate Fare Variance / Tamper',
          Icons.ShieldAlert,
          () => {
            setConfirmAction(null);
            const targetVehicle =
              state.vehicles.find((v) => v.status === 'On Route') || state.vehicles[0];
            if (!targetVehicle) return notify('No vehicles available');
            const timestamp = getCurrentTimestamp();

            updateStoreState((prev) => ({
              ...prev,
              reconciliation: [
                {
                  id: 'rec_' + timestamp,
                  vehicleId: targetVehicle.id,
                  unit: targetVehicle.unit,
                  routeId: targetVehicle.routeId,
                  shift: 'Live Shift Check',
                  afcsCardTaps: 12,
                  afcsRevenue: 168,
                  cashPassengers: 28,
                  cashRemitted: 330,
                  passengerCount: 58,
                  studentCheckIns: 25,
                  afcsOfflineMins: 22,
                  source: 'Simulated AFCS + PAO Tally',
                  status: 'Open',
                  at: timestamp,
                },
                ...(prev.reconciliation || []),
              ],
              alerts: [
                {
                  id: 'a_rec_' + timestamp,
                  type: 'Fare Variance',
                  vehicleId: targetVehicle.id,
                  msg: `${targetVehicle.unit} shift flagged: 18-passenger variance and 22 min AFCS reader gap — operational review recommended.`,
                  sev: 'High',
                  at: timestamp,
                  status: 'Open',
                },
                ...prev.alerts,
              ],
            }));
            notify(`Fare variance flagged on ${targetVehicle.unit}`);
          }
        ),

        // Demand Surge
        renderActionButton(
          'Trigger Demand Surge',
          Icons.Users,
          () => {
            setConfirmAction(null);
            const timestamp = getCurrentTimestamp();
            updateStoreState((prev) => ({
              ...prev,
              demand: prev.demand.map((d, index) =>
                index === 1
                  ? { ...d, count: d.count + 20, level: 'High', at: timestamp }
                  : d
              ),
              alerts: [
                {
                  id: 'a' + timestamp,
                  type: 'High Demand',
                  msg: 'Critical passenger crowd surge at SM City pickup terminal.',
                  sev: 'High',
                  at: timestamp,
                  status: 'Open',
                },
                ...prev.alerts,
              ],
            }));
            notify('Demand surge added at SM City (+20)');
          }
        ),

        // Trigger Breakdown
        renderActionButton(
          'Simulate Unit Breakdown',
          Icons.AlertTriangle,
          () => {
            setConfirmAction(null);
            const operatingVehicle = state.vehicles.find(
              (v) => v.status === 'On Route'
            );
            if (!operatingVehicle) return notify('No On Route units left to mark Out of Service');
            const timestamp = getCurrentTimestamp();

            updateStoreState((prev) => ({
              ...prev,
              vehicles: prev.vehicles.map((v) =>
                v.id === operatingVehicle.id
                  ? { ...v, status: 'Out of Service' }
                  : v
              ),
              alerts: [
                {
                  id: 'a' + timestamp,
                  type: 'Out of Service',
                  vehicleId: operatingVehicle.id,
                  msg: `${operatingVehicle.unit} reported an unscheduled mechanical breakdown.`,
                  sev: 'High',
                  at: timestamp,
                  status: 'Open',
                },
                ...prev.alerts,
              ],
            }));
            notify(`${operatingVehicle.unit} marked Out of Service`);
          }
        ),

        // Heavy Traffic Jam
        renderActionButton(
          'Inject Heavy Traffic',
          Icons.Clock,
          () => {
            setConfirmAction(null);
            const targetRoad =
              state.traffic.find((t) => t.level !== 'Heavy') || state.traffic[0];
            if (!targetRoad) return notify('No traffic corridors available');
            const timestamp = getCurrentTimestamp();

            updateStoreState((prev) => ({
              ...prev,
              traffic: prev.traffic.map((t) =>
                t.id === targetRoad.id
                  ? { ...t, level: 'Heavy', at: timestamp, src: 'Simulated' }
                  : t
              ),
            }));
            notify(`Heavy traffic injected on ${targetRoad.road}`);
          }
        ),

        // Limited Seats Capacity
        renderActionButton(
          'Low Seat Capacity',
          Icons.Bus,
          () => {
            setConfirmAction(null);
            const targetVehicle =
              state.vehicles.find(
                (v) => v.status === 'On Route' && (v.avail === null || v.avail > 2)
              ) || state.vehicles.find((v) => v.status === 'On Route');
            if (!targetVehicle) return notify('No On Route units available');
            const nextAvail = targetVehicle.avail === 2 ? 0 : 2;

            updateStoreState((prev) => ({
              ...prev,
              vehicles: prev.vehicles.map((v) =>
                v.id === targetVehicle.id
                  ? { ...v, avail: nextAvail, seatSrc: 'Simulated' }
                  : v
              ),
            }));
            notify(`${targetVehicle.unit} seat capacity set to ${nextAvail}`);
          }
        ),

        // Inject PAO Sample Observation
        renderActionButton(
          'PAO Observation',
          Icons.MapPin,
          () => {
            setConfirmAction(null);
            const timestamp = getCurrentTimestamp();
            updateStoreState((prev) => ({
              ...prev,
              obs: [
                {
                  id: 'o' + timestamp,
                  type: 'Jeepney Shortage',
                  loc: 'Mandurriao',
                  sev: 'High',
                  desc: 'Severe bottleneck at station, passenger queue exceeding terminal capacity.',
                  at: timestamp,
                },
                ...prev.obs,
              ],
            }));
            notify('PAO observation added (Mandurriao)');
          }
        )
      )
    ),

    // Row 2: System & View Controls
    h(
      'div',
      { className: 'demo-group' },
      h('span', { className: 'demo-group-label' }, 'System & View'),
      h(
        'div',
        { className: 'demo-cockpit-pills', style: { flex: 1 } },
        renderActionButton(
          state.link ? 'Fleet Feed: Live' : 'Fleet Feed: Delayed',
          Icons.Signal,
          () => {
            setConfirmAction(null);
            const nextLink = !state.link;
            updateStoreState((prev) => ({ ...prev, link: !prev.link }));
            notify(nextLink ? 'Fleet feed restored: Live' : 'Fleet feed set to Delayed');
          }
        ),
        renderActionButton(
          hasDeviceFrames ? 'Device Mockups: On' : 'Device Mockups: Off',
          hasDeviceFrames ? Icons.Smartphone : Icons.Monitor,
          () => {
            setConfirmAction(null);
            const nextPhone = !hasDeviceFrames;
            updateStoreState((prev) => ({ ...prev, phone: nextPhone }));
            notify(nextPhone ? 'Device mockups enabled' : 'Device mockups off (Clean view)');
          }
        ),
        onToggleFullView &&
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                setConfirmAction(null);
                onToggleFullView();
              },
            },
            h(Icons.Monitor, { size: 12 }),
            'Full View (Ctrl+Shift+D)'
          ),
        renderActionButton(
          confirmAction === 'reset' ? 'Confirm Reset?' : 'Reset Demo Data',
          Icons.Refresh,
          () => {
            if (confirmAction !== 'reset') {
              setConfirmAction('reset');
              notify('Click "Confirm Reset?" again to restore defaults');
              return;
            }
            setConfirmAction(null);
            StoreActions.reset();
            notify('Demo data reset to defaults');
          },
          confirmAction === 'reset'
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'x',
            onClick: () => {
              if (confirmAction !== 'clear') {
                setConfirmAction('clear');
                notify('Click "Confirm Clear?" again to wipe localStorage');
                return;
              }
              setConfirmAction(null);
              StoreActions.clear();
              notify('Browser storage cleared & reinitialized');
            },
          },
          h(Icons.Trash, { size: 12 }),
          confirmAction === 'clear' ? 'Confirm Clear?' : 'Clear Storage'
        ),
        lastFeedback &&
          h('span', { className: 'demo-feedback', role: 'status' }, lastFeedback),
        onClose &&
          h(
            'button',
            {
              type: 'button',
              onClick: onClose,
              style: { marginLeft: 'auto' },
            },
            'Close'
          )
      )
    )
  );
}
const Demo = DemoControls; // Backward-compatible alias

/**
 * Main Application Shell Component
 */
function App() {
  const state = useStoreState();
  const [showDemo, setShowDemo] = useState(false);
  const [hideChrome, setHideChrome] = useState(false);
  const [shortcutHint, setShortcutHint] = useState('');
  const hideChromeRef = useRef(hideChrome);
  hideChromeRef.current = hideChrome;

  const showToast = (msg) => setShortcutHint(msg);

  const toggleFullView = () => {
    const next = !hideChromeRef.current;
    hideChromeRef.current = next;
    setShowDemo(false);
    setHideChrome(next);
    showToast(
      next
        ? 'Full View Mode — Press Ctrl+Shift+D to show demo tools'
        : 'Demo controls restored'
    );
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleFullView();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!shortcutHint) return;
    const timer = setTimeout(() => setShortcutHint(''), 2500);
    return () => clearTimeout(timer);
  }, [shortcutHint]);

  const currentMode =
    DISPLAY_MODES.find((m) => m[0] === state.mode) ||
    DISPLAY_MODES.find((m) => m[0] === 'o') ||
    DISPLAY_MODES[0];
  const visibleViews = currentMode[2];
  const hasDeviceFrames = state.phone === true;
  const isSingleCleanView = !hasDeviceFrames && visibleViews.length === 1;

  const personaTabs = [
    ['o', 'Cooperative'],
    ['c', 'Commuter'],
    ['p', 'PAO Monitor'],
    ['all', 'Compare All'],
  ];

  return h(
    'div',
    null,
    // Clean 3-Zone Header (hidden in Full View Mode)
    !hideChrome &&
      h(
        'header',
        { className: 'app-header' },
        // Left: Brand
        h(
          'div',
          { className: 'header-brand' },
          h('span', { className: 'logo' }, 'W'),
          h(
            'div',
            { className: 'brand' },
            h('b', null, 'WaitLess'),
            h('small', null, 'Iloilo PUV Operations')
          )
        ),

        // Center: 1-Click Persona Switcher
        h(
          'nav',
          { className: 'header-tabs', 'aria-label': 'Workspace views' },
          personaTabs.map(([modeKey, label]) =>
            h(
              'button',
              {
                key: modeKey,
                type: 'button',
                className: state.mode === modeKey ? 'p' : '',
                onClick: () =>
                  updateStoreState((prev) => ({ ...prev, mode: modeKey })),
              },
              label
            )
          )
        ),

        // Right: Live Simulation Toggle + Demo Controls Drawer Button
        h(
          'div',
          { className: 'header-actions' },
          h(
            'button',
            {
              type: 'button',
              className: `live-pill ${state.sim ? 'is-live' : 'is-paused'}`,
              onClick: () =>
                updateStoreState((prev) => ({ ...prev, sim: !prev.sim })),
              title: state.sim
                ? 'Click to pause fleet simulation'
                : 'Click to resume fleet simulation',
            },
            h('span', { className: 'live-dot' }),
            state.sim ? 'Live' : 'Paused'
          ),
          h(
            'button',
            {
              type: 'button',
              className: showDemo ? 'p' : '',
              'aria-expanded': showDemo,
              onClick: () => setShowDemo((prev) => !prev),
              style: {
                borderRadius: 'var(--radius-full)',
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
              },
            },
            h(Icons.Sliders, { size: 13 }),
            'Demo Controls'
          )
        )
      ),

    // Collapsible Simulation Scenario Drawer (hidden by default and in Full View Mode)
    !hideChrome &&
      showDemo &&
      h(DemoControls, {
        onClose: () => setShowDemo(false),
        onToggleFullView: toggleFullView,
        onNotify: showToast,
      }),

    // Main Workspace Viewport
    isSingleCleanView
      ? (() => {
          const viewKey = visibleViews[0];
          const Component = VIEW_COMPONENTS[viewKey];
          const isMobileView = viewKey === 'c' || viewKey === 'p';

          return h(
            'main',
            {
              className: `workspace-shell ${
                isMobileView ? 'single-mobile' : 'single-desktop'
              }${hideChrome ? ' full-view' : ''}`,
            },
            h(
              'section',
              {
                className: 'panel clean-panel',
                'aria-label': VIEW_TITLES[viewKey],
              },
              isMobileView &&
                !hideChrome &&
                h(
                  'h2',
                  null,
                  h(
                    'span',
                    { className: 'ico' },
                    h(viewKey === 'c' ? Icons.Smartphone : Icons.MapPin, {
                      size: 16,
                    })
                  ),
                  h(
                    'span',
                    null,
                    VIEW_TITLES[viewKey],
                    h(
                      'small',
                      null,
                      viewKey === 'c'
                        ? 'Commuter Mobile Passenger View'
                        : 'PAO Field Terminal View'
                    )
                  )
                ),
              h(Component)
            ),
            state.second && viewKey === 'o' && h(SecondScreen)
          );
        })()
      : h(
          'main',
          {
            className: `grid ${hasDeviceFrames ? 'fr' : ''} ${
              hideChrome ? 'full-view' : ''
            }`.trim(),
            style: hasDeviceFrames
              ? {}
              : {
                  gridTemplateColumns: `repeat(auto-fit, minmax(${
                    visibleViews.length > 2 ? '340px' : '420px'
                  }, 1fr))`,
                },
          },
          ['c', 'o', 'p'].map((viewKey) => {
            const Component = VIEW_COMPONENTS[viewKey];
            const isVisible = visibleViews.includes(viewKey);

            const frameClass = hasDeviceFrames
              ? viewKey === 'o'
                ? ' mon'
                : ' ph'
              : '';
            const wrapperClass = hasDeviceFrames && viewKey === 'o' ? 'devm' : '';

            const iconComponent =
              viewKey === 'c'
                ? Icons.Smartphone
                : viewKey === 'o'
                ? Icons.Monitor
                : Icons.MapPin;

            return h(
              'div',
              {
                key: viewKey,
                className: wrapperClass,
                style: { display: isVisible ? 'block' : 'none' },
              },
              h(
                'section',
                {
                  key: viewKey,
                  className: `panel${frameClass}`,
                  style: { display: isVisible ? 'block' : 'none' },
                  'aria-label': VIEW_TITLES[viewKey],
                },
                h(
                  'h2',
                  null,
                  h('span', { className: 'ico' }, h(iconComponent, { size: 16 })),
                  h(
                    'span',
                    null,
                    VIEW_TITLES[viewKey],
                    h(
                      'small',
                      null,
                      {
                        c: 'Commuter Mobile Passenger App',
                        o: 'Cooperative Operations Center',
                        p: 'PAO Field Terminal Monitor',
                      }[viewKey]
                    )
                  )
                ),
                h(Component)
              )
            );
          }),
          // Embedded second screen display if enabled
          state.second && visibleViews.includes('o') && h(SecondScreen)
        ),

    // Transient Full View shortcut toast
    shortcutHint &&
      h(
        'div',
        { className: 'shortcut-toast', role: 'status', 'aria-live': 'polite' },
        shortcutHint
      )
  );
}

window.WaitLessApp = {
  DISPLAY_MODES,
  MODES,
  VIEW_TITLES,
  TITLE,
  VIEW_COMPONENTS,
  COMP,
  DemoControls,
  Demo,
  App,
};
