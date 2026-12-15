const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const path = require("node:path");

// Use the per-user ProgID. Leave UserChoice and other applications' defaults alone.
// The program is fixed. Paths containing quotes, Unicode or shell characters are data.
const script = String.raw`
$ErrorActionPreference = 'Stop'
$base = [Microsoft.Win32.Registry]::CurrentUser
$classes = 'Software\Classes\'
$id = 'MStruct.AnalysisEditor.Document'
$ext = $classes + '.mstruct'
$key = $classes + $id
$verb = $key + '\shell\open\command'
$command = '"' + $env:MSTRUCT_ASSOC_EXE + '" -- "%1"'
function Read-AssociationValue($sub, $name = '') {
  $k = $base.OpenSubKey($sub)
  if ($k) { try { return $k.GetValue($name) } finally { $k.Dispose() } }
}
function Write-AssociationValue($sub, $name, $value) {
  $k = $base.CreateSubKey($sub)
  try { $k.SetValue($name, $value, [Microsoft.Win32.RegistryValueKind]::String) } finally { $k.Dispose() }
}
function Remove-AssociationValue($sub, $name) {
  $k = $base.OpenSubKey($sub, $true)
  if ($k) { try { $k.DeleteValue($name, $false) } finally { $k.Dispose() } }
}
$existing = Read-AssociationValue $verb
if ($env:MSTRUCT_ASSOC_ACTION -eq 'status') {
  if (!$existing) { 'none' } elseif ($existing -eq $command) { 'current' } else { 'other' }
  exit 0
}
if ($env:MSTRUCT_ASSOC_ACTION -eq 'register') {
  Write-AssociationValue $key '' 'MStruct Analysis'
  Write-AssociationValue ($key + '\DefaultIcon') '' ('"' + $env:MSTRUCT_ASSOC_EXE + '",0')
  Write-AssociationValue $verb '' $command
  Write-AssociationValue ($ext + '\OpenWithProgids') $id ''
  if (![Microsoft.Win32.Registry]::GetValue('HKEY_CLASSES_ROOT\.mstruct', '', $null)) {
    Write-AssociationValue $ext '' $id
  }
} elseif ($env:MSTRUCT_ASSOC_ACTION -eq 'remove' -and $existing -eq $command) {
  if ((Read-AssociationValue $ext) -eq $id) { Remove-AssociationValue $ext '' }
  Remove-AssociationValue ($ext + '\OpenWithProgids') $id
  $base.DeleteSubKeyTree($key, $false)
} else { throw 'Invalid association action' }
Add-Type -Namespace MStruct -Name Shell -MemberDefinition '[System.Runtime.InteropServices.DllImport("shell32.dll")] public static extern void SHChangeNotify(int id, uint flags, System.IntPtr a, System.IntPtr b);'
[MStruct.Shell]::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero)
if ($env:MSTRUCT_ASSOC_ACTION -eq 'register') { 'current' } else { 'none' }
`;

async function runAssociation(action) {
  const exe = path.join(process.env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const { stdout } = await promisify(execFile)(exe, ["-NoProfile", "-NonInteractive", "-Command", script], {
    windowsHide: true, timeout: 15000,
    env: { ...process.env, MSTRUCT_ASSOC_ACTION: action, MSTRUCT_ASSOC_EXE: process.execPath },
  });
  return stdout.trim();
}

function setupFileAssociation({ app, ipcMain, shell, assertTrustedSender, run = runAssociation }) {
  ipcMain.handle("mstruct:association", async (event, action) => {
    assertTrustedSender(event);
    if (!app.isPackaged || process.platform !== "win32") return "unsupported";
    if (action === "settings") return shell.openExternal("ms-settings:defaultapps");
    if (!["status", "register", "remove"].includes(action)) throw Error("association-action");
    return run(action);
  });
}
module.exports = { setupFileAssociation };
