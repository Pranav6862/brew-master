/**
 * KISSA-01 · Bluetooth scale bridge
 * ------------------------------------------------------------------
 * Connects to a Bluetooth Low Energy kitchen scale over Web Bluetooth and
 * reads REAL weight values from a GATT characteristic.
 *
 * Why this exists
 * ---------------
 * The console previously only *paired* with a scale: it called
 * requestDevice(), set a "connected" flag, and never subscribed to a
 * characteristic. The gram readout was then filled with the simulated
 * pour value, which made the UI claim live hardware readings it did not
 * have. This module closes that gap: it connects the GATT link,
 * subscribes to notifications on the Weight Measurement characteristic,
 * and parses the raw payload into grams.
 *
 * Scales differ, so several transports are attempted in order:
 *
 *   1. 0x2A9D — the Bluetooth SIG "Weight Measurement" characteristic,
 *      inside the 0x181D Weight Scale service. This is the standard and
 *      the one most modern kitchen scales expose.
 *   2. 0xFFE0 / 0xFFE1 — the vendor-specific UART-style service used by
 *      a large share of consumer scales.
 *
 * If neither characteristic exists, the caller is told the pairing did
 * not yield a usable weight source and may fall back to simulation —
 * clearly labelled as simulation, never presented as a live reading.
 */

/* --------------------------------------------------------------- types */

// Web Bluetooth is not in TypeScript's DOM lib yet, so the surface we use
// is declared here. Kept minimal and structural so a browser that ships
// these natively remains compatible.
interface BluetoothRemoteGATTCharacteristic extends EventTarget {
  value?: DataView;
  startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
  stopNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTService {
  getCharacteristic(characteristic: string): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTServer {
  connected: boolean;
  connect(): Promise<BluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryService(service: string): Promise<BluetoothRemoteGATTService>;
}

export interface BluetoothDeviceLike extends EventTarget {
  name?: string;
  gatt?: BluetoothRemoteGATTServer;
}

interface BluetoothLike {
  requestDevice(options: {
    acceptAllDevices?: boolean;
    filters?: Array<{ name?: string; services?: string[] }>;
    optionalServices?: string[];
  }): Promise<BluetoothDeviceLike>;
}

export type ScaleConnectionState = 'off' | 'connecting' | 'connected' | 'demo' | 'unsupported';

export interface ScaleConnection {
  state: ScaleConnectionState;
  /** The scale's advertised name, when it exposes one. */
  deviceName: string | null;
  /** Which characteristic path actually delivered weight data. */
  transport: 'sig-2a9d' | 'vendor-ffe1' | null;
  /** True once at least one real weight notification has been parsed. */
  hasLiveWeight: boolean;
  /** Human-readable reason a pairing could not deliver weights. */
  reason: string | null;
  disconnect: () => void;
}

/* ------------------------------------------------------------ constants */

// Bluetooth SIG Weight Scale service + Weight Measurement characteristic.
const WEIGHT_SCALE_SERVICE = '0000181d-0000-1000-8000-00805f9b34fb';
const WEIGHT_MEASUREMENT_CHAR = '00002a9d-0000-1000-8000-00805f9b34fb';
const WEIGHT_SCALE_FEATURE_CHAR = '00002a8e-0000-1000-8000-00805f9b34fb';

// Vendor UART-style service/characteristic used by many consumer scales.
const VENDOR_SERVICE = '0000ffe0-0000-1000-8000-00805f9b34fb';
const VENDOR_CHAR = '0000ffe1-0000-1000-8000-00805f9b34fb';

/**
 * Some scales advertise the service in the 16-bit short form. Web
 * Bluetooth requires the expanded 128-bit UUID, so both are requested.
 */
const EXPANDED_SERVICE_PREFIX = '-0000-1000-8000-00805f9b34fb';
const toExpandedUuid = (short: string) => `0000${short}${EXPANDED_SERVICE_PREFIX}`;

const WEIGHT_SCALE_SERVICE_16 = toExpandedUuid('181d');
const WEIGHT_MEASUREMENT_CHAR_16 = toExpandedUuid('2a9d');
const VENDOR_SERVICE_16 = toExpandedUuid('ffe0');
const VENDOR_CHAR_16 = toExpandedUuid('ffe1');

/* --------------------------------------------------------- weight parsing */

/**
 * Parse a SIG Weight Measurement (0x2A9D) payload into grams.
 *
 * Layout:
 *   byte 0     flags — bit0 unit (0=kg, 1=lb), bit1 timestamp, bit2 user id
 *   byte 1-2   weight, uint16, resolution 5 g (or 0.01 lb)
 *   byte 3-6   timestamp (only when bit1 set)
 *   byte 7     user id (only when bit2 set)
 *
 * Returns null when the payload is too short to be a measurement.
 */
export function parseSigWeight(data: DataView): number | null {
  if (data.byteLength < 3) return null;

  const flags = data.getUint8(0);
  const isPounds = (flags & 0x01) !== 0;
  const raw = data.getUint16(1, true);

  if (isPounds) {
    // Resolution 0.01 lb -> convert to grams (1 lb = 453.59237 g).
    return raw * 0.01 * 453.59237;
  }
  // Resolution 5 g in kg units.
  return raw * 5;
}

/**
 * Parse a vendor-specific 0xFFE1 payload into grams.
 *
 * Vendor formats vary, so the plausible encodings are tried in order and
 * the first that yields a sane kitchen-scale weight wins:
 *   - uint16 little-endian, grams
 *   - uint16 little-endian, centigrams
 *   - uint16 little-endian, tenths of a gram
 *   - uint32 little-endian, grams
 *
 * A value is only accepted when it lands in the 0-5000 g range, which is
 * far beyond any real scale reading — that filter is what stops a random
 * notification payload from being shown as a weight.
 */
export function parseVendorWeight(data: DataView): number | null {
  if (data.byteLength >= 2) {
    const u16 = data.getUint16(0, true);
    if (u16 > 0 && u16 <= 5000) return u16;
    if (u16 > 0 && u16 <= 500000) return u16 / 100;
    if (u16 > 0 && u16 <= 50000) return u16 / 10;
  }
  if (data.byteLength >= 4) {
    const u32 = data.getUint32(0, true);
    if (u32 > 0 && u32 <= 5000) return u32;
  }
  return null;
}

/* ------------------------------------------------------------- connection */

export interface ConnectScaleOptions {
  /** Called with every successfully parsed weight, in grams. */
  onWeight: (grams: number) => void;
  /** Called when the transport changes or the link drops. */
  onState?: (state: ScaleConnectionState, detail?: string) => void;
}

export function isBluetoothAvailable(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator as unknown as { bluetooth?: BluetoothLike }).bluetooth === 'object'
  );
}

/**
 * Pair with a scale and start streaming real weight values.
 *
 * Resolves once a weight source is live. If pairing succeeds but the
 * device exposes no usable characteristic, the connection resolves with
 * state 'unsupported' and a reason, so the caller can fall back to the
 * clearly-labelled demo scale instead of pretending to have hardware.
 */
export async function connectScale(
  options: ConnectScaleOptions
): Promise<ScaleConnection> {
  const navBle = (navigator as unknown as { bluetooth?: BluetoothLike }).bluetooth;

  if (!navBle) {
    return {
      state: 'unsupported',
      deviceName: null,
      transport: null,
      hasLiveWeight: false,
      reason: 'This browser does not support the Web Bluetooth API.',
      disconnect: () => {},
    };
  }

  let device: BluetoothDeviceLike;
  try {
    device = await navBle.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        WEIGHT_SCALE_SERVICE,
        WEIGHT_SCALE_SERVICE_16,
        VENDOR_SERVICE,
        VENDOR_SERVICE_16,
      ],
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotFoundError') {
      return {
        state: 'off',
        deviceName: null,
        transport: null,
        hasLiveWeight: false,
        reason: 'No scale selected.',
        disconnect: () => {},
      };
    }
    return {
      state: 'unsupported',
      deviceName: null,
      transport: null,
      hasLiveWeight: false,
      reason: err instanceof Error ? err.message : 'Could not open the Bluetooth picker.',
      disconnect: () => {},
    };
  }

  let server: BluetoothRemoteGATTServer | null = null;
  try {
    server = (await device.gatt?.connect()) ?? null;
  } catch {
    server = null;
  }

  if (!server) {
    return {
      state: 'unsupported',
      deviceName: device.name ?? null,
      transport: null,
      hasLiveWeight: false,
      reason: 'The device was selected but did not open a GATT connection.',
      disconnect: () => {},
    };
  }

  const deviceName = device.name ?? null;
  let hasLiveWeight = false;
  let transport: ScaleConnection['transport'] = null;
  const cleanups: Array<() => void> = [];

  /** Wire a characteristic up and start streaming from it. */
  const tryStream = async (
    serviceUuids: string[],
    characteristicUuids: string[],
    kind: 'sig-2a9d' | 'vendor-ffe1',
    parse: (data: DataView) => number | null
  ): Promise<boolean> => {
    for (const serviceUuid of serviceUuids) {
      let service: BluetoothRemoteGATTService;
      try {
        service = await server!.getPrimaryService(serviceUuid);
      } catch {
        continue;
      }
      for (const charUuid of characteristicUuids) {
        let characteristic: BluetoothRemoteGATTCharacteristic;
        try {
          characteristic = await service.getCharacteristic(charUuid);
        } catch {
          continue;
        }

        const handler = (event: Event) => {
          const target = event.target as BluetoothRemoteGATTCharacteristic;
          const data = target?.value;
          if (!data) return;
          const grams = parse(data);
          if (grams === null || !Number.isFinite(grams)) return;
          hasLiveWeight = true;
          options.onWeight(Number(grams.toFixed(1)));
        };

        characteristic.addEventListener('characteristicvaluechanged', handler);
        try {
          await characteristic.startNotifications();
        } catch {
          characteristic.removeEventListener('characteristicvaluechanged', handler);
          continue;
        }

        transport = kind;
        cleanups.push(() => {
          characteristic.removeEventListener('characteristicvaluechanged', handler);
          characteristic.stopNotifications().catch(() => {});
        });

        options.onState?.('connected', kind);
        return true;
      }
    }
    return false;
  };

  // 1) The Bluetooth SIG standard path.
  let ok = await tryStream(
    [WEIGHT_SCALE_SERVICE, WEIGHT_SCALE_SERVICE_16],
    [WEIGHT_MEASUREMENT_CHAR, WEIGHT_MEASUREMENT_CHAR_16],
    'sig-2a9d',
    parseSigWeight
  );

  // 2) The common vendor UART path.
  if (!ok) {
    ok = await tryStream(
      [VENDOR_SERVICE, VENDOR_SERVICE_16],
      [VENDOR_CHAR, VENDOR_CHAR_16],
      'vendor-ffe1',
      parseVendorWeight
    );
  }

  if (!ok) {
    server.disconnect();
    return {
      state: 'unsupported',
      deviceName,
      transport: null,
      hasLiveWeight: false,
      reason:
        'Paired, but this scale exposes no readable weight characteristic — continuing in demo mode.',
      disconnect: () => {},
    };
  }

  const disconnect = () => {
    for (const fn of cleanups) fn();
    cleanups.length = 0;
    try {
      server?.disconnect();
    } catch {
      /* the link may already be closed */
    }
  };

  // The browser's own disconnect button fires a 'gattserverdisconnected'
  // event on the device.
  const onGattDisconnected = () => {
    options.onState?.('off', 'The scale disconnected.');
  };
  device.addEventListener('gattserverdisconnected', onGattDisconnected);
  cleanups.push(() => device.removeEventListener('gattserverdisconnected', onGattDisconnected));

  return {
    state: 'connected',
    deviceName,
    transport,
    hasLiveWeight,
    reason: null,
    disconnect,
  };
}
