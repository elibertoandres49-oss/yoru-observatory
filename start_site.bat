@echo off
chcp 65001 >nul
cd /d "%~dp0"
title YORU - Nocturnal Observatory

where py >nul 2>nul
if %errorlevel%==0 (
  py -3 serve_site.py
  goto :end
)

where python >nul 2>nul
if %errorlevel%==0 (
  python serve_site.py
  goto :end
)

echo.
echo 未找到 Python。请安装 Python 3，或把整个文件夹交给任意静态 HTTP 服务器。
echo.
pause

:end
