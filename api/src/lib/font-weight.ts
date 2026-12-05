// Rango de pesos de una tipografía subida, para la regla @font-face.
// Solo se leen archivos sfnt sin comprimir (.ttf y .otf): si el archivo tiene la
// tabla fvar con el eje wght, se usa su rango real (por ejemplo "100 900").
// En woff, woff2 o ante cualquier dato inesperado se usa el peso normal.

export const DEFAULT_WEIGHT_RANGE = "400";

const TABLE_DIRECTORY = 12;
const TABLE_RECORD_SIZE = 16;
const FVAR_HEADER_SIZE = 16;
const AXIS_RECORD_MIN_SIZE = 20;

const tagAt = (data: Buffer, offset: number) => data.toString("latin1", offset, offset + 4);
// Fixed 16.16 a entero.
const fixedAt = (data: Buffer, offset: number) => Math.round(data.readInt32BE(offset) / 65536);

function findTable(data: Buffer, tag: string) {
  if (data.length < TABLE_DIRECTORY) {
    return null;
  }
  const numTables = data.readUInt16BE(4);
  for (let i = 0; i < numTables; i++) {
    const record = TABLE_DIRECTORY + i * TABLE_RECORD_SIZE;
    if (record + TABLE_RECORD_SIZE > data.length) {
      return null;
    }
    if (tagAt(data, record) === tag) {
      const offset = data.readUInt32BE(record + 8);
      const length = data.readUInt32BE(record + 12);
      return offset + length <= data.length ? { offset, length } : null;
    }
  }
  return null;
}

function wghtAxisRange(data: Buffer) {
  const fvar = findTable(data, "fvar");
  if (!fvar || fvar.length < FVAR_HEADER_SIZE) {
    return null;
  }
  const end = fvar.offset + fvar.length;
  const axesStart = fvar.offset + data.readUInt16BE(fvar.offset + 4);
  const axisCount = data.readUInt16BE(fvar.offset + 8);
  const axisSize = data.readUInt16BE(fvar.offset + 10);
  if (axisSize < AXIS_RECORD_MIN_SIZE) {
    return null;
  }
  for (let i = 0; i < axisCount; i++) {
    const axis = axesStart + i * axisSize;
    if (axis + AXIS_RECORD_MIN_SIZE > end) {
      return null;
    }
    if (tagAt(data, axis) === "wght") {
      return { min: fixedAt(data, axis + 4), max: fixedAt(data, axis + 12) };
    }
  }
  return null;
}

export function readWeightRange(data: Buffer, format: string): string {
  if (format !== "truetype" && format !== "opentype") {
    return DEFAULT_WEIGHT_RANGE;
  }
  try {
    const range = wghtAxisRange(data);
    // CSS acepta pesos de 1 a 1000.
    if (!range || range.min < 1 || range.max > 1000 || range.min > range.max) {
      return DEFAULT_WEIGHT_RANGE;
    }
    return range.min === range.max ? String(range.min) : `${range.min} ${range.max}`;
  } catch {
    return DEFAULT_WEIGHT_RANGE;
  }
}
