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

  globalThis.SkyZip = Object.freeze({ create });
})();
