$signature = @"
using System;
using System.Runtime.InteropServices;

public static class AegisInput {
  [StructLayout(LayoutKind.Sequential)]
  public struct POINT {
    public int X;
    public int Y;
  }

  [DllImport("user32.dll")]
  public static extern bool SetCursorPos(int X, int Y);

  [DllImport("user32.dll")]
  public static extern bool GetCursorPos(out POINT lpPoint);

  [DllImport("user32.dll")]
  public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  public static extern int GetSystemMetrics(int nIndex);

  [DllImport("user32.dll")]
  public static extern short GetAsyncKeyState(int vKey);
}
"@

Add-Type -TypeDefinition $signature -Language CSharp

$MOUSEEVENTF_LEFTDOWN = 0x0002
$MOUSEEVENTF_LEFTUP = 0x0004

function Write-BridgeResponse($payload) {
  $json = @{ ok = $true; payload = $payload } | ConvertTo-Json -Compress -Depth 6
  [Console]::Out.WriteLine($json)
  [Console]::Out.Flush()
}

function Write-BridgeError($message) {
  $json = @{ ok = $false; error = $message } | ConvertTo-Json -Compress -Depth 4
  [Console]::Out.WriteLine($json)
  [Console]::Out.Flush()
}

while (($line = [Console]::In.ReadLine()) -ne $null) {
  try {
    $command = $line | ConvertFrom-Json

    switch ($command.type) {
      "move" {
        [AegisInput]::SetCursorPos([int]$command.x, [int]$command.y) | Out-Null
        Write-BridgeResponse @{ x = [int]$command.x; y = [int]$command.y }
      }
      "down" {
        [AegisInput]::mouse_event($MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
        Write-BridgeResponse @{ down = $true }
      }
      "up" {
        [AegisInput]::mouse_event($MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
        Write-BridgeResponse @{ down = $false }
      }
      "pos" {
        $point = New-Object AegisInput+POINT
        [AegisInput]::GetCursorPos([ref]$point) | Out-Null
        Write-BridgeResponse @{ x = $point.X; y = $point.Y }
      }
      "foreground" {
        $handle = [AegisInput]::GetForegroundWindow()
        Write-BridgeResponse @{ hwnd = $handle.ToInt64().ToString() }
      }
      "buttons" {
        Write-BridgeResponse @{
          left = (([AegisInput]::GetAsyncKeyState(0x01) -band 0x8000) -ne 0)
          right = (([AegisInput]::GetAsyncKeyState(0x02) -band 0x8000) -ne 0)
          middle = (([AegisInput]::GetAsyncKeyState(0x04) -band 0x8000) -ne 0)
        }
      }
      "screen" {
        Write-BridgeResponse @{
          x = [AegisInput]::GetSystemMetrics(76)
          y = [AegisInput]::GetSystemMetrics(77)
          width = [AegisInput]::GetSystemMetrics(78)
          height = [AegisInput]::GetSystemMetrics(79)
        }
      }
      "exit" {
        Write-BridgeResponse @{ exiting = $true }
        exit 0
      }
      default {
        Write-BridgeError "Unknown command."
      }
    }
  } catch {
    Write-BridgeError $_.Exception.Message
  }
}
