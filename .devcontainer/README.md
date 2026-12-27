# C/C++ include paths

On first setup, the container copies the default C/C++ configuration into
`myfirstproject/.vscode/c_cpp_properties.json` before the editor opens.
The default uses the Basalt headers from the current Pebble SDK.

Setup leaves existing configurations untouched. If VS Code cannot find
`pebble.h`, add the SDK path from [the template](c_cpp_properties.json)
to your active configuration’s `includePath`. Replace `basalt` with the
target platform when working on platform-specific code.

The first Pebble build generates the application-specific
`message_keys.auto.h` and `src/resource_ids.auto.h` headers.
