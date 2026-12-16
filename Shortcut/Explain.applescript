on run
    set executable to (POSIX path of (path to home folder)) & "Applications/Sarashina Image.app/Contents/MacOS/SarashinaImage"
    do shell script quoted form of executable & " --explain"
end run
