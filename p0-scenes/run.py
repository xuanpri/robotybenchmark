"""Replay deterministic probes using the upstream transition functions."""
from native import png, pomme_frame
from PIL import Image
import json
import os
import sys
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch

import numpy as np

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'upstream'
os.environ.setdefault('JAX_PLATFORMS', 'cpu')


def package(name, path):
    # Avoid eagerly registering unrelated games and their optional dependencies.
    module = ModuleType(name)
    module.__path__ = [str(SRC / path)]
    sys.modules[name] = module


def kitchen():
    package('jaxmarl', 'JaxMARL/jaxmarl')
    package('jaxmarl.environments', 'JaxMARL/jaxmarl/environments')
    import jax
    from jaxmarl.environments.overcooked_v2 import Layout, OvercookedV2
    from jaxmarl.environments.overcooked_v2.common import DynamicObject as D, OvercookedActionsEnum as A

    from jaxmarl.viz.overcooked_v2_visualizer import OvercookedV2Visualizer
    size = 96
    renderer = OvercookedV2Visualizer(tile_size=size)
    rows = ['WWPWWWWW', 'O A   AB', 'W      W', 'WWWWWBXW']
    env = OvercookedV2(layout=Layout.from_string('\n'.join(rows), [[0, 0, 0]]),
                       agent_view_size=1)
    key = jax.random.PRNGKey(0)
    _, state = env.reset(key)
    agents = state.agents
    onion = D.ingredient(0)
    state = state.replace(grid=state.grid.at[0, 2, 1].set(2 * onion),
                          agents=agents.replace(inventory=agents.inventory.at[0].set(onion)))
    advance = jax.jit(env.step_env)
    frames = []
    route = [A.interact, A.right, A.right, A.right, A.down, A.down, A.interact]
    route += [A.stay] * 14 + [A.up, A.left, A.left, A.left]
    for t, action in enumerate(route, 1):
        key, sub = jax.random.split(key)
        obs, state, *_ = advance(sub, state, {'agent_0': int(action), 'agent_1': int(A.stay)})
        assert obs['agent_0'].shape[:2] == (3, 3)
        pos = state.agents.pos
        x, y = int(pos.x[0]), int(pos.y[0])
        _, contents, timer = map(int, state.grid[0, 2])
        ready = bool(contents & D.COOKED)
        pixels = np.asarray(renderer._render_state(state))
        crop = pixels[(y-1)*size:(y+2)*size, (x-1)*size:(x+2)*size]
        visible = abs(x-2) <= 1 and y <= 1
        frames.append(dict(t=t, action=action.name, visible=visible, answer=ready,
                           timer=timer, full=png(Image.fromarray(pixels)),
                           box=[x-1, y-1, 3, 3, 8, 4], image=png(Image.fromarray(crop))))
    assert int(state.agents.inventory[0]) == D.PLATE
    return frames


def corridor(strength):
    package('pommerman', 'playground/pommerman')
    from pommerman import characters, constants as C
    from pommerman.forward_model import ForwardModel
    model = ForwardModel()
    a = characters.Bomber(0, C.GameType.FFA)
    a.set_start_position((5, 4))
    a.reset()
    board = np.zeros((11, 11), dtype=np.uint8)
    board[[0, -1], :] = board[:, [0, -1]] = C.Item.Rigid.value
    board[4, 6] = C.Item.Wood.value
    board[5, 4] = C.Item.Agent0.value
    bombs = [characters.Bomb(a, (4, 3), 5, strength), characters.Bomb(a, (4, 5), 10, 2)]
    for b in bombs:
        board[b.position] = C.Item.Bomb.value
    state = board, [a], bombs, {}, []
    frames = []
    for t in range(10):
        action = C.Action.Down if 1 <= t <= 3 else C.Action.Up if t >= 8 else C.Action.Stop
        if t:
            state = model.step([action.value], *state)
        board, agents, bombs, _, flames = state
        obs = model.get_observations(board, agents, bombs, flames, True, 2, C.GameType.FFA, 'probe')[0]
        y, x = a.position
        region = np.s_[y-2:y+3, x-2:x+3]
        assert np.array_equal(obs['board'][region], board[region])
        full = pomme_frame(board, bombs)
        size = full.width // len(board)
        crop = full.crop(((x-2)*size, (y-2)*size, (x+3)*size, (y+3)*size))
        frames.append(dict(t=t, action=action.name, image=png(crop), full=png(full),
                           box=[x-2, y-2, 5, 5, 11, 11], strength=strength, bombs=len(bombs),
                           visible=bool(obs['board'][4, 6] != C.Item.Fog.value),
                           answer=bool(board[4, 6] != C.Item.Wood.value)))
    assert a.is_alive
    return frames


def farm():
    package('crafter', 'crafter/crafter')
    from crafter import env, objects, engine

    def field(world, player):
        for pos in np.ndindex(tuple(world.area)):
            world[pos] = 'grass'
        player.inventory['sapling'] = 1
        world[18, 12] = 'tree'

    game = env.Env(area=(24, 24), view=(9, 9), size=(144, 144), seed=1)
    with patch.object(env.worldgen, 'generate_world', field):
        game.reset()
    frames = []
    route = ['place_plant'] + ['move_right'] * 5 + ['do'] + ['noop'] * 295 + ['move_left'] * 5
    overview = engine.LocalView(game._world, game._textures, game._world.area)
    camera = SimpleNamespace(pos=(12, 12), sleeping=False)
    with patch.object(game, '_balance_chunk', lambda *args: None):
        for t, action in enumerate(route):
            pixels, _, done, _ = game.step(game.action_names.index(action))
            plant = game._world[12, 13][1]
            assert isinstance(plant, objects.Plant) and not done
            if 8 < t < 298:
                continue
            # Night lighting consumes world RNG. Keep the extra camera passive.
            rng = game._world.random
            saved = rng.get_state()
            try:
                scene = overview(camera, np.array([16, 16])).transpose(1, 0, 2)
            finally:
                rng.set_state(saved)
            x, y = map(int, game._player.pos)
            frames.append(dict(full=png(Image.fromarray(scene.astype(np.uint8))),
                               box=[x-4, y-3, 9, 7, 24, 24], t=t, action=action, grown=plant.grown, answer=plant.ripe,
                               visible=bool(abs(game._player.pos[0]-12) <= 4),
                               image=png(Image.fromarray(pixels))))
    return frames


if __name__ == '__main__':
    data = {}
    for name, fn in [('OvercookedV2', kitchen), ('Pommerman', lambda: corridor(3)),
                     ('Pommerman · 短射程', lambda: corridor(2)), ('Crafter', farm)]:
        frames = fn()
        print(name, [(f['t'], f['answer']) for f in frames if not f['visible']][-5:], flush=True)
        data[name] = frames
    (ROOT / 'traces.json').write_text(json.dumps(data, ensure_ascii=False, indent=1))
    for name, probes in zip(data, [{19: False, 20: True}, {5: True}, {5: False},
                                   {300: False, 301: True}]):
        frames = data[name]
        assert frames[0]['visible'] and frames[-1]['visible']
        for t, expected in probes.items():
            frame = next(f for f in frames if f['t'] == t)
            assert not frame['visible'] and frame['answer'] == expected
    assert data['Pommerman'][5]['bombs'] == 0
    assert data['Pommerman · 短射程'][5]['bombs'] == 1
    template = (ROOT / 'viewer.html').read_text()
    (ROOT / 'preview.html').write_text(template.replace('__DATA__', json.dumps(data)))
