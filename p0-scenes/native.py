"""Headless entry points for the upstream renderers."""
import base64
import io
from functools import lru_cache

from PIL import Image


def png(image):
    stream = io.BytesIO()
    image.save(stream, format='PNG')
    return base64.b64encode(stream.getvalue()).decode()


@lru_cache(maxsize=1)
def pomme_viewer():
    import gym.utils
    import pyglet
    from unittest.mock import patch

    pyglet.options['headless'] = True
    import pyglet.graphics
    # Legacy imports used by graphics.py on Gym 0.10 and pyglet 1.x.
    with patch.object(gym.utils, 'reraise', create=True), patch.object(
            pyglet.graphics, 'OrderedGroup', pyglet.graphics.Group, create=True):
        from pommerman.graphics import PommeViewer, ResourceManager, constants
    viewer = PommeViewer.__new__(PommeViewer)
    viewer._board_size = 11
    size = 80
    width = size * viewer._board_size
    viewer.window = pyglet.window.Window(width=width, height=width, visible=False)
    viewer._resource_manager = ResourceManager(constants.GameType.FFA)
    return viewer, size


def pomme_frame(board, bombs):
    import pyglet
    viewer, size = pomme_viewer()
    viewer.window.switch_to()
    viewer.window.clear()
    viewer._batch = pyglet.graphics.Batch()
    viewer.set_bombs(bombs)
    sprites = viewer.render_board(board, 0, 0, size, top=10 * size)
    viewer._batch.draw()
    buffer = pyglet.image.get_buffer_manager().get_color_buffer().get_image_data()
    image = Image.frombytes('RGBA', (buffer.width, buffer.height),
                            buffer.get_data('RGBA', -4 * buffer.width))
    for sprite in sprites:
        sprite.delete()
    return image.convert('RGB')
