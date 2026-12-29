import math,itertools
from math import sqrt
from functools import lru_cache
def radii(a):
    return [0.175 + 0.105 * sqrt(m) for (x, v, m) in a]
def flight(a, p):
    if a[0][1] > 0:
        return _flight(tuple(map(tuple, a)), p)
    v = _flight(tuple(((-x, -v, m) for (x, v, m) in a)), p)
    return dict(v, side=1 - v['side'], positions=[[-x for x in row] for row in v['positions']]) if v else None
@lru_cache(256)
def _flight(a, p):
    n = len(a)
    r = radii(a)
    x = [q[0] for q in a]
    v = [q[1] for q in a]
    mass = [q[2] for q in a]
    t = 0.0
    captures = {}
    hits = []
    order = sorted(range(n), key=x.__getitem__)
    impulse = False
    while t < 18 and 0 in order:
        events = [(19.0, 'done', 0)]
        for when in [0, 1, 2, 3, 5]:
            if when >= t - 1e-08 and when not in captures:
                events.append((float(when), 'frame', when))
        for i in order:
            if abs(v[i]) > 1e-08:
                events.append((t + ((2.89 if v[i] > 0 else -2.89) - x[i]) / v[i], 'exit', i))
        for (i, j) in zip(order, order[1:]):
            if v[i] > v[j] + 1e-08:
                gap = x[j] - x[i] - r[i] - r[j]
                events.append((t + max(gap, 0) / (v[i] - v[j]), 'hit', (i, j)))
        if p and hits and (not impulse):
            events.append((hits[0][0] + 0.85, 'spring', 0))
        (end, event, idx) = min(events)
        if end < t - 1e-07 or len(hits) > 15:
            return None
        for i in order:
            x[i] += (end - t) * v[i]
        t = end
        if event == 'frame':
            captures[idx] = x[:]
        if event == 'hit':
            (i, j) = idx
            d = 2 * (v[i] - v[j]) / (mass[i] + mass[j])
            v[i] -= mass[j] * d
            v[j] += mass[i] * d
            hits.append([t, i, j])
            if p and len(hits) == 1:
                v[0] = -0.66
        if event == 'spring':
            impulse = True
            v[0] = 0.91
        if event == 'exit':
            if idx == 0:
                return dict(time=t, side=int(x[0] > 0), hits=hits, positions=list(captures.values()))
            if t < 5:
                return None
            order.remove(idx)
        if event == 'done':
            break
    return None
MULTI = {2, 4, 5, 10, 23, 26, 28, 30, 37, 38, 40, 45, 49, 51}
CROSS = {6, 7, 12, 15, 22, 29, 33, 41, 42, 43, 44}
TWO = {25, 34, 50} | CROSS
LIMIT = {7: 12, 12: 12, 15: 11, 22: 13, 29: 13, 33: 13}
PAIR = {3, 17, 23, 32, 35, 47, 52}
OBS = [0, 1, 2, 3, 5]
def clip(x):
    return min(1, max(0, x))
def plans(s, n):
    if s == 47:
        return [(a, b, k) for (a, b) in itertools.combinations(range(n), 2) for k in range(2)]
    orders = list(itertools.permutations(range(n))) if s in MULTI else [(i,) for i in range(2 if s in TWO else n)]
    return [a + (k,) for a in orders for k in range(2)] if s in PAIR else orders
def sample(s, a, p, t):
    if s == 50:
        return flight(a, p)['positions'][OBS.index(t)]
    us = []
    for (i, (tau, v, b)) in enumerate(a):
        u = t
        if p:
            if s in (6, 7, 8, 9, 13, 14, 17, 18, 19, 21, 24, 25, 31, 35, 37, 38, 39, 41, 42, 43, 45, 47, 48, 51, 52):
                u = [0, 2.45, 0.15, 2.95, 4, 5][int(t)] if t in range(6) else t
            elif s in (11, 12, 10, 33):
                u = [0, 1.6, 1.62, 3.7, 4.5, 5][int(t)] if t in range(6) else t
            elif s in (2, 4, 5, 16, 20, 23, 26, 28, 29, 30, 32):
                u = [0, 3.15, 0.1, 3.35, 4, 5][int(t)] if t in range(6) else t
        x = 0.78 + v * (u - tau)
        if s in (7, 12, 15, 22, 29, 33):
            x = 0.5 + v * (u - tau)
        if s == 11:
            x = 1 - (max(tau - u, 0) / tau) ** 1.45
        if s == 48:
            x = 0.05 + 0.85 * (u / tau) ** 1.65
        if s in (31, 32):
            x = (u - tau) * v
        if s == 25:
            x = (u - tau) * v * (-1) ** i
        if s == 47:
            x = math.sin((u - tau) * v)
        if s in (34, 50):
            x = t / tau
        if s == 1:
            x = 1 - math.exp(-v * (t + max(0, 12 - tau) * 0.35))
        us.append(x)
    return us
def run(s, a, p, t, plan, get, trace=False):
    n = len(a)
    k = plan[0]
    b = plan[-1]
    end = t
    log = []

    def record(i, start, end, what):
        if trace:
            log.append([what, i + 1, start, end])
    if t < 6 or t > LIMIT.get(s, 16):
        return False
    if s in MULTI:
        order = plan[:n]
        clock = t
        done = set()
        store = []
        vol = [get(5)[i] for i in range(n)]
        last = 5
        if s == 10:
            arrival = [x[0] for x in a]
            if not -1 <= t - arrival[k] <= 0.55 or k != arrival.index(min(arrival)):
                return False
            record(k, t, t + 1, '移入单格缓存')
            next_free = t + 1
            for i in order[1:]:
                if arrival[i] < next_free - 0.45:
                    return False
                next_free = max(next_free, arrival[i]) + 1
                record(i, next_free - 1, next_free, '直送扫描')
            record(k, next_free, next_free + 1, '释放缓存')
            return log if trace else True
        for (j, i) in enumerate(order):
            (tau, v, h) = a[i]
            if s == 30 and j:
                record(order[j - 1], clock, clock + 1, '单筐卸货')
                clock += 1
            span = 3 if s in (5, 45) else 2
            end = clock + span
            x = get(clock + 1)[i]
            if s == 2:
                if not 0.72 <= x + v * (0.3 + h) <= 0.882:
                    return False
                if any((get(clock)[l] > 0.9 for l in range(n) if l not in done)):
                    return False
            if s == 4:
                if not 0.703 <= x <= 0.86:
                    return False
                store.append((end, 0.013 + 0.012 * h))
            if s == 5:
                if not 0.68 <= x <= 0.88 or get(end)[i] - 0.12 - 0.04 * h > 0.87:
                    return False
            if s == 23:
                if not 0.705 <= x + (0.095 if b else -0.012) * h <= 0.865:
                    return False
            if s in (26, 30) and (not 0.709 <= x <= 0.858):
                return False
            if s == 28 and (not (0.69 <= x <= 0.865 and 0.63 <= x - 0.1 * h <= 0.85)):
                return False
            if s == 37:
                for l in range(n):
                    if l not in done:
                        vol[l] += (clock + 1 - last) * a[l][1] * n / (n - j)
                last = clock + 1
                if not 0.68 <= vol[i] <= 0.905:
                    return False
            if s == 38 and (x < 0.705 or end > tau + 2.6 + h):
                return False
            if s in (40, 49):
                amount = clip((end - tau) * (0.75 + h * 0.18)) - clip((clock - tau) * (0.75 + h * 0.18))
                if amount < 0.72:
                    return False
            if s == 45 and (clock < tau - 2.6 or end > tau + 2.6):
                return False
            if s == 51 and (not -0.7 <= clock - tau <= 1):
                return False
            record(i, clock, end, {2: '关火送杯', 4: '起锅暂存', 5: '占柜冷却装盒', 23: ['隔热钳落模', '金属钳落模'][b % 2], 26: '行走采剪入筐', 28: '放帘锁止', 30: '走至采收区装筐', 37: '关阀重分流', 38: '遮盖收回', 40: '放匹配碗接料取回', 45: '装运接电返回', 49: '放杯接液上架', 51: '放行扫描'}[s])
            done.add(i)
            clock = end
        if s == 4:
            if any((1 - (clock - u) * rate < 0.8 for (u, rate) in store)):
                return False
            record(i, clock, clock + 1, '同步装盘')
        if s == 30:
            record(i, clock, clock + 1, '末筐卸货')
        return log if trace else True
    if s in CROSS:
        if s == 6:
            if abs(get(t + 1)[0] - 0.78) > 0.055:
                return False
            for j in range(1, n):
                if j - 1 == k and abs(get(t + 1)[j] - 0.78) < 0.16:
                    return False
        elif s == 15:
            if k == 1:
                if t < 7 or t + 6 > 14 or abs(get(t + 5)[0] - 0.5) < 0.13:
                    return False
            elif any((abs(get(u)[i] - 0.5) < 0.116 for i in range(n) for u in range(t, t + 4))):
                return False
        elif s in (7, 12, 22, 29, 33):
            for j in range(n):
                start = t + j + (2 if k and j and (s not in (7, 12)) else 0)
                centre = 0.32 + 0.36 * k if s in (7, 12) else 0.5
                if min(get(start)[j], get(start + 1)[j]) <= centre + 0.107 and max(get(start)[j], get(start + 1)[j]) >= centre - 0.107:
                    return False
                record(j, start, start + 1, '通过占用区')
        else:
            for j in range(n):
                if k and t < 7:
                    return False
                if j < 2 and j != k:
                    continue
                arrival = t + (2 + k if j < 2 else 4 if k == 0 else 3)
                limit = 0.78 if j < 2 else 0.81 if k else 0.72
                if get(arrival)[j] >= limit:
                    return False
                record(j, t, arrival, '逐段通过')
        record(k, t, t + {15: 6 if k else 3, 6: 1}.get(s, n + 2 * k if s in (22, 29, 33) else 4), '完成路线')
        return log if trace else True
    (tau, v, h) = a[k]
    x = get(t + 1)[k] if s != 50 else None
    if s == 1:
        z = get(t + 3)
        if not 0.45 <= z[k] <= 0.53 or z[k] < max(z):
            return False
        end = t + 3
    elif s == 3:
        slot = round((t + 1) * 0.25 + a[0][2] * 2 - k * 2 / n) % 2
        if b != slot or not 0.718 <= x <= 0.84 or (not 0.68 <= get(t + 2)[k] <= 0.95):
            return False
        record(b, t, t + 1, '扣杯')
        end = t + 2
    elif s in (8, 17, 35, 48):
        if s in (17, 35) and b != int(h > 0.5):
            return False
        if abs(x - (0.9 if s == 48 else 0.78)) > 0.052:
            return False
        if s == 35 and any((i != k and (a[i][2] > 0.5) == bool(b) and (abs(get(t + 1)[i] - 0.78) < 0.04) for i in range(n))):
            return False
        end = t + 2
    elif s in (9, 11, 13, 14, 16, 18, 19, 20, 21, 24, 39):
        if t < 6 + (1 if k == 1 and s in (11, 13, 18) else 0):
            return False
        if s == 11:
            if t < tau or t + 2 > tau + 3 + h * 2:
                return False
        elif s in (9, 13, 14, 18):
            if t < tau - 0.35 or t + 2 > tau + 3.1 + h:
                return False
        elif s == 16:
            if any((abs(get(u)[k] - 0.78) > 0.104 or abs(math.sin((u - tau) * 0.54)) * h > 0.52 for u in (t, t + 1, t + 2))):
                return False
        elif s == 19:
            if abs(x - 0.78) > 0.072 or abs(get(t + 3)[k] - 0.78 - 2 * v + h * 0.045) > 0.072:
                return False
            record(k, t, t + 2, '过入口闸')
            record(k, t + 2, t + 4, '过联络闸')
        elif s == 20:
            if any((abs(get(u)[k] - 0.78) > 0.112 or abs(math.sin((u - tau) * 0.43)) * h > 0.65 for u in (t, t + 1, t + 2))):
                return False
        elif s in (21, 24):
            if abs(x - 0.78) > 0.065 or abs(x + h * 0.057 - 0.81) > 0.052:
                return False
        elif s == 39 and any((abs(get(u)[k] - 0.78) > 0.12 for u in range(t, t + 3))):
            return False
        end = t + (4 if s == 19 else 2)
    elif s == 25:
        if any((abs((u * (-1) ** i - 0.5 * k + 0.5) % 1 - 0.5) > 0.085 for (i, u) in enumerate(get(t + 1)))):
            return False
        if n == 3 and k != int(a[2][2] > 0.5):
            return False
        end = t + 1
    elif s in (31, 32):
        if any((abs((get(u)[k] + 0.5) % 1 - 0.5) > 0.116 for u in (t, t + 2))):
            return False
        if s == 32 and b != int(math.sin(h * 6 + (t + 1) * 0.62) > 0):
            return False
        if s == 31 and math.cos(h * 6 + t * 0.5) < -0.78:
            return False
        end = t + 2
    elif s in (34, 50):
        outcome = flight(a, p) if s == 50 else dict(time=a[0][0], side=exit_side(s, a, p))
        if not t + 0.6 <= outcome['time'] <= t + 2 or k != outcome['side']:
            return False
        end = t + 2
    elif s == 46:
        if tau != min((z[0] for z in a)) or not tau - 3 <= t <= tau - 1:
            return False
        end = t + 1
    elif s == 47:
        z = get(t + 1)
        if abs(z[k] - z[plan[1]]) > 0.4 or int(z[k] + z[plan[1]] > 0) != b:
            return False
        end = t + 2
    elif s == 52:
        q = [clip((t + 2 - u) * v0 * 3) for (u, v0, _) in a]
        q[k] *= 0.42 if b == 0 else 1.65
        if not 0.54 <= sum(q) <= 1.64 or abs(sum((q[i] * a[i][2] for i in range(n))) / sum(q) - 0.5) > 0.135 or q[k] == 0:
            return False
        end = t + 2
    else:
        raise KeyError(s)
    return log if trace else True
def exit_side(s, a, p=0):
    if s == 50:
        return flight(a, p)['side']
    angle = 0.17
    for (j, (_, _, h)) in enumerate(a):
        angle = 2 * (h - 0.5) - angle
        if p and (not j):
            angle += 0.39
    return int(angle > 0)
