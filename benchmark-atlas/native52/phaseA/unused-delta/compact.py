"""Lossless transfer of fixed-size, Up-filtered RGBA scanlines. Standard library runtime."""
import hashlib, json, struct, zlib
from functools import lru_cache

HEADER = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000200000001400806000000cac8c40b')
SIZE = 320 * 2049

def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

def filtered(png):
    if png[:33] != HEADER:
        raise ValueError('unexpected PNG header')
    parts = []
    at = 33
    while at < len(png):
        n = int.from_bytes(png[at:at+4], 'big')
        tag, data = png[at+4:at+8], png[at+8:at+8+n]
        if chunk(tag,data) != png[at:at+12+n]:
            raise ValueError('invalid PNG chunk')
        at += 12+n
        if tag == b'IEND':
            break
        if tag != b'IDAT':
            raise ValueError(tag)
        parts.append(data)
    raw = zlib.decompress(b''.join(parts))
    if len(raw) != SIZE or raw[::2049] != bytes([2])*320:
        raise ValueError('unexpected PNG scanlines')
    return raw

def xor(a,b):
    return (int.from_bytes(a,'little') ^ int.from_bytes(b,'little')).to_bytes(SIZE,'little')

class Frames:
    def __init__(self, archive, manifest):
        self.archive = archive
        self.hashes = manifest['hashes']
        self.index = manifest['deltas']

    @lru_cache(maxsize=12)
    def raw(self, key):
        base,name = self.index[key]
        pixels = zlib.decompress(self.archive.read(name))
        if base:
            pixels = xor(pixels,self.raw(base))
        if len(pixels)!=SIZE or hashlib.sha256(pixels).hexdigest()!=key:
            raise ValueError('Frame mismatch '+name)
        return pixels

    def verify(self, path, digest):
        return hashlib.sha256(self.raw(self.hashes[path])).hexdigest()==digest

    @lru_cache(maxsize=24)
    def image(self,key):
        return HEADER + chunk(b'IDAT',zlib.compress(self.raw(key),1)) + chunk(b'IEND',b'')

    def read(self,path):
        return self.image(self.hashes[path])
