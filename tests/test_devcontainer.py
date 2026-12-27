import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


class DevContainerTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        source = Path(__file__).resolve().parents[1] / ".devcontainer"
        container = shutil.copytree(source, root / ".devcontainer")
        self.config = json.loads((container / "devcontainer.json").read_text())
        self.workspace = root / Path(self.config["workspaceFolder"]).name
        self.workspace.mkdir()
        self.properties = self.workspace / ".vscode" / "c_cpp_properties.json"

    def create_workspace(self):
        subprocess.run(
            ["sh", "-c", self.config["updateContentCommand"]],
            cwd=self.workspace,
            check=True,
        )

    def test_editor_waits_for_workspace_setup(self):
        self.assertEqual(self.config["waitFor"], "updateContentCommand")

    def generated_include_paths(self):
        self.create_workspace()
        properties = json.loads(self.properties.read_text())
        return properties["configurations"][0]["includePath"]

    def test_first_open_has_project_and_sdk_includes(self):
        paths = self.generated_include_paths()
        self.assertIn("${workspaceFolder}/**", paths)
        self.assertIn(
            "${env:HOME}/.pebble-sdk/SDKs/current/sdk-core/pebble/basalt/include",
            paths,
        )

    @unittest.skipUnless(
        (Path.home() / ".pebble-sdk/SDKs/current").is_dir(),
        "requires a local Pebble SDK",
    )
    def test_installed_sdk_resolves_pebble_header(self):
        headers = [
            Path(path.replace("${env:HOME}", str(Path.home()))) / "pebble.h"
            for path in self.generated_include_paths()
            if path.startswith("${env:HOME}/")
        ]
        self.assertTrue(
            any(header.is_file() for header in headers),
            f"Could not find pebble.h at {headers}",
        )

    def test_rebuild_preserves_custom_configuration(self):
        self.properties.parent.mkdir()
        custom = '{"configurations":[{"name":"Custom","includePath":["/local/sdk"]}]}'
        self.properties.write_text(custom)
        self.create_workspace()
        self.assertEqual(self.properties.read_text(), custom)

    def test_existing_configuration_without_include_path_is_untouched(self):
        self.properties.parent.mkdir()
        custom = '{"configurations":[{"name":"Custom","defines":["DEBUG"]}]}'
        self.properties.write_text(custom)
        self.create_workspace()
        self.assertEqual(self.properties.read_text(), custom)

    def test_setup_skips_symlinked_editor_directory(self):
        target = self.workspace / "shared"
        target.mkdir()
        self.properties.parent.symlink_to(target, target_is_directory=True)
        self.create_workspace()
        self.assertTrue(self.properties.parent.is_symlink())
        self.assertEqual(list(target.iterdir()), [])

    def test_setup_preserves_dangling_and_live_properties_symlinks(self):
        self.properties.parent.mkdir()
        target = self.workspace / "custom.json"
        self.properties.symlink_to(target)
        self.create_workspace()
        self.assertEqual(self.properties.readlink(), target)
        self.assertFalse(target.exists())

        target.write_text("custom")
        self.create_workspace()
        self.assertEqual(self.properties.readlink(), target)
        self.assertEqual(target.read_text(), "custom")

    def test_repeated_setup_preserves_edits_after_first_open(self):
        self.create_workspace()
        properties = json.loads(self.properties.read_text())
        properties["configurations"][0]["includePath"].append("/local/headers")
        edited = json.dumps(properties, indent=4)
        self.properties.write_text(edited)

        for _ in range(2):
            self.create_workspace()
            self.assertEqual(self.properties.read_text(), edited)
