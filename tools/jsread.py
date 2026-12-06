"""jsread · read a javascript object literal out of a source file.

seed.js is hand-written es modules, not json: unquoted keys, single quotes,
comments, trailing commas. json.loads cannot read it and there is no node on
this mac to run it. this is a small tolerant reader for exactly that shape.
it reads data only. it never evaluates anything.
"""

import re

WORD = re.compile(r"[A-Za-z_$][A-Za-z0-9_$]*")
NUM = re.compile(r"-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")

ESCAPES = {'n': '\n', 't': '\t', 'r': '\r', 'b': '\b', 'f': '\f',
           '"': '"', "'": "'", '\\': '\\', '/': '/', '\n': ''}


class Reader:
    def __init__(self, text, pos=0):
        self.s = text
        self.i = pos

    def error(self, msg):
        line = self.s.count('\n', 0, self.i) + 1
        raise ValueError('%s at line %d' % (msg, line))

    def skip(self):
        while self.i < len(self.s):
            c = self.s[self.i]
            if c in ' \t\r\n':
                self.i += 1
            elif self.s.startswith('//', self.i):
                nl = self.s.find('\n', self.i)
                self.i = len(self.s) if nl < 0 else nl + 1
            elif self.s.startswith('/*', self.i):
                end = self.s.find('*/', self.i + 2)
                self.i = len(self.s) if end < 0 else end + 2
            else:
                return

    def value(self):
        self.skip()
        if self.i >= len(self.s):
            self.error('ran out of file')
        c = self.s[self.i]
        if c == '{':
            return self.obj()
        if c == '[':
            return self.arr()
        if c == '"' or c == "'":
            return self.string()
        m = NUM.match(self.s, self.i)
        if m:
            self.i = m.end()
            raw = m.group(0)
            return float(raw) if ('.' in raw or 'e' in raw or 'E' in raw) else int(raw)
        m = WORD.match(self.s, self.i)
        if m:
            self.i = m.end()
            w = m.group(0)
            if w == 'true':
                return True
            if w == 'false':
                return False
            if w in ('null', 'undefined'):
                return None
            self.error('unexpected word %r' % w)
        self.error('unexpected character %r' % c)

    def string(self):
        quote = self.s[self.i]
        self.i += 1
        out = []
        while self.i < len(self.s):
            c = self.s[self.i]
            if c == '\\':
                nxt = self.s[self.i + 1]
                if nxt == 'u':
                    out.append(chr(int(self.s[self.i + 2:self.i + 6], 16)))
                    self.i += 6
                    continue
                out.append(ESCAPES.get(nxt, nxt))
                self.i += 2
                continue
            if c == quote:
                self.i += 1
                return ''.join(out)
            out.append(c)
            self.i += 1
        self.error('unterminated string')

    def key(self):
        self.skip()
        c = self.s[self.i]
        if c == '"' or c == "'":
            return self.string()
        m = WORD.match(self.s, self.i)
        if not m:
            self.error('bad key')
        self.i = m.end()
        return m.group(0)

    def obj(self):
        self.i += 1
        out = {}
        while True:
            self.skip()
            if self.s[self.i] == '}':
                self.i += 1
                return out
            k = self.key()
            self.skip()
            if self.s[self.i] != ':':
                self.error('expected a colon after %r' % k)
            self.i += 1
            out[k] = self.value()
            self.skip()
            if self.s[self.i] == ',':
                self.i += 1

    def arr(self):
        self.i += 1
        out = []
        while True:
            self.skip()
            if self.s[self.i] == ']':
                self.i += 1
                return out
            out.append(self.value())
            self.skip()
            if self.s[self.i] == ',':
                self.i += 1


def read_export(text, name):
    """pull one `export const NAME = <literal>` out of a module."""
    m = re.search(r'export\s+const\s+' + re.escape(name) + r'\s*=\s*', text)
    if not m:
        raise ValueError('no export named %s' % name)
    return Reader(text, m.end()).value()
