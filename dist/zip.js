(() => {
  "use strict";

  const encoder = new TextEncoder();
  const utf8 = 0x0800;
  const dosDate = 0x0021;
  const version = 20;
  const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
    let crc = byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return crc;
  });

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
    return (crc ^ 0xffffffff) >>> 0;
  }

  function create(projectName, files) {
    const entries = Object.entries(files);
    const local = [];
    const central = [];
    let offset = 0;
    let centralSize = 0;

    // STORE preserves text and binary resources without a compression dependency.
    for (const [path, source] of entries) {
      const name = encoder.encode(projectName + "/" + path);
      const data = typeof source === "string" ? encoder.encode(source) : source;
      const crc = crc32(data);

      const file = new DataView(new ArrayBuffer(30));
      file.setUint32(0, 0x04034b50, true);
      file.setUint16(4, version, true);
      file.setUint16(6, utf8, true);
      file.setUint16(12, dosDate, true);
      file.setUint32(14, crc, true);
      file.setUint32(18, data.length, true);
      file.setUint32(22, data.length, true);
      file.setUint16(26, name.length, true);
      local.push(file.buffer, name, data);

      const directory = new DataView(new ArrayBuffer(46));
      directory.setUint32(0, 0x02014b50, true);
      directory.setUint16(4, version, true);
      directory.setUint16(6, version, true);
      directory.setUint16(8, utf8, true);
      directory.setUint16(14, dosDate, true);
      directory.setUint32(16, crc, true);
      directory.setUint32(20, data.length, true);
      directory.setUint32(24, data.length, true);
      directory.setUint16(28, name.length, true);
      directory.setUint32(42, offset, true);
      central.push(directory.buffer, name);

      offset += file.byteLength + name.length + data.length;
      centralSize += directory.byteLength + name.length;
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...local, ...central, end.buffer], { type: "application/zip" });
  }

  async function readEntry(archive, entry) {
    const { offset, method, compressedSize, size, crc, directoryOffset } = entry;
    const header = new DataView(await archive.slice(offset, offset + 30).arrayBuffer());
    if (header.byteLength !== 30 || header.getUint32(0, true) !== 0x04034b50) throw new Error("Invalid ZIP entry");
    const start = offset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
    if (start + compressedSize > directoryOffset) throw new Error("Truncated ZIP entry");
    const contents = archive.slice(start, start + compressedSize);
    const data = new Uint8Array(size);
    if (method === 0 && size === compressedSize) {
      data.set(new Uint8Array(await contents.arrayBuffer()));
    } else if (method === 8) {
      const reader = contents.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
      let written = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (written + value.length > size) {
          await reader.cancel();
          throw new Error("ZIP entry exceeds its declared size");
        }
        data.set(value, written);
        written += value.length;
      }
      if (written !== size) throw new Error("Truncated ZIP entry");
    } else {
      throw new Error("Unsupported ZIP compression");
    }
    if (crc32(data) !== crc) throw new Error("Invalid ZIP checksum");
    return data;
  }

  async function read(archive, names, maxEntryBytes) {
    const tailStart = Math.max(0, archive.size - 65_557);
    const tail = new DataView(await archive.slice(tailStart).arrayBuffer());
    let end = tail.byteLength - 22;
    while (end >= 0 && (tail.getUint32(end, true) !== 0x06054b50
      || end + 22 + tail.getUint16(end + 20, true) !== tail.byteLength)) end--;
    if (end < 0 || tail.getUint16(end + 4, true) !== 0 || tail.getUint16(end + 6, true) !== 0) {
      throw new Error("Invalid ZIP directory");
    }
    const directorySize = tail.getUint32(end + 12, true);
    const directoryOffset = tail.getUint32(end + 16, true);
    if (directorySize > 16 * 1024 * 1024 || directoryOffset + directorySize > tailStart + end) {
      throw new Error("Unsupported ZIP directory");
    }
    const directory = await archive.slice(directoryOffset, directoryOffset + directorySize).arrayBuffer();
    const entries = new DataView(directory);
    const decoder = new TextDecoder();
    const selected = new Map();
    for (let at = 0; at < directorySize;) {
      if (at + 46 > directorySize || entries.getUint32(at, true) !== 0x02014b50) throw new Error("Invalid ZIP record");
      const nameLength = entries.getUint16(at + 28, true);
      const nameEnd = at + 46 + nameLength;
      const next = nameEnd + entries.getUint16(at + 30, true) + entries.getUint16(at + 32, true);
      if (next > directorySize) throw new Error("Truncated ZIP record");
      const name = decoder.decode(new Uint8Array(directory, at + 46, nameLength));
      if (names.has(name)) {
        const size = entries.getUint32(at + 24, true);
        const compressedSize = entries.getUint32(at + 20, true);
        if (selected.has(name) || size > maxEntryBytes || compressedSize > maxEntryBytes
          || (entries.getUint16(at + 8, true) & 1)) throw new Error("Invalid ZIP resource");
        selected.set(name, { directoryOffset, size, compressedSize, method: entries.getUint16(at + 10, true),
          crc: entries.getUint32(at + 16, true), offset: entries.getUint32(at + 42, true) });
      }
      at = next;
    }
    if (selected.size !== names.size) throw new Error("Missing ZIP resources");
    return new Map(await Promise.all([...selected].map(async ([name, entry]) => [name, await readEntry(archive, entry)])));
  }

  globalThis.SkyZip = Object.freeze({ create, read });
})();
