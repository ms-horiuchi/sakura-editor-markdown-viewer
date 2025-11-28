// サクラエディタ マクロ: Markdown プレビュー

var shell = new ActiveXObject("WScript.Shell");

try {
    // 1. テキスト取得
    var text = Editor.GetSelectedString(0);
    if (text === "") {
        Editor.SelectAll();
        text = Editor.GetSelectedString(0);
        Editor.CancelMode();
    }

    // 2. 初期化
    var fso = new ActiveXObject("Scripting.FileSystemObject");
    var tempPath = shell.ExpandEnvironmentStrings("%TEMP%");
    var tempFile = tempPath + "\\sakura_md_preview.html";

    // マクロファイル自身のパスを取得
    var scriptFullPath = Editor.ExpandParameter("$M");
    var scriptDir = fso.GetParentFolderName(scriptFullPath);

    // ローカルファイルのパスを構築（libsフォルダ配下）
    var markedPath = scriptDir + "\\libs\\marked.min.js";
    var cssPath = scriptDir + "\\libs\\github-markdown-light.min.css";

    // CDN URLを構築（CDN優先、フォールバックとしてローカルファイル）
    var markedUrl = "https://cdn.jsdelivr.net/npm/marked/marked.min.js";
    var cssUrl = "https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.2.0/github-markdown-light.min.css";

    // ローカルファイルの存在確認（フォールバック用）
    var localMarkedUrl = "";
    var localCssUrl = "";
    if (fso.FileExists(markedPath) && fso.FileExists(cssPath)) {
        localMarkedUrl = "file:///" + markedPath.replace(/\\/g, '/');
        localCssUrl = "file:///" + cssPath.replace(/\\/g, '/');
    }

    // 3. JScript用に文字列をエスケープする関数
    function escapeForJs(str) {
        if (!str) return '""';
        return '"' + str.replace(/\\/g, '\\\\')
                        .replace(/"/g, '\\"')
                        .replace(/\r/g, '\\r')
                        .replace(/\n/g, '\\n')
                        .replace(/\t/g, '\\t') + '"';
    }

    // 4. エスケープ処理実行
    var safeText = escapeForJs(text);

    // 5. HTMLテンプレート（CDN優先、フォールバック付き）
    var cssOnError = localCssUrl ? " onerror=\"this.href='" + localCssUrl + "'\"" : "";
    var markedOnError = localMarkedUrl ? " onerror=\"var s=document.createElement('script');s.src='" + localMarkedUrl + "';document.head.appendChild(s);\"" : "";

    var htmlContent = "<!DOCTYPE html>\n" +
    "<html>\n" +
    "<head>\n" +
    "<meta charset=\"UTF-8\">\n" +
    "<title>Markdown Preview</title>\n" +
    "<link rel=\"stylesheet\" href=\"" + cssUrl + "\"" + cssOnError + ">\n" +
    "<script src=\"" + markedUrl + "\"" + markedOnError + "></script>\n" +
    "<style>\n" +
    "    body { box-sizing: border-box; min-width: 200px; max-width: 980px; margin: 0 auto; padding: 45px; }\n" +
    "    @media (max-width: 767px) { body { padding: 15px; } }\n" +
    "</style>\n" +
    "</head>\n" +
    "<body>\n" +
    "<div id=\"content\" class=\"markdown-body\"></div>\n" +
    "<script>\n" +
    "    function renderMarkdown() {\n" +
    "        if (typeof marked !== 'undefined') {\n" +
    "            var rawMarkdown = " + safeText + ";\n" +
    "            document.getElementById('content').innerHTML = marked.parse(rawMarkdown);\n" +
    "        } else {\n" +
    "            setTimeout(renderMarkdown, 100);\n" +
    "        }\n" +
    "    }\n" +
    "    renderMarkdown();\n" +
    "</script>\n" +
    "</body>\n" +
    "</html>";

    // 6. ファイル保存
    var stream = new ActiveXObject("ADODB.Stream");
    stream.Type = 2; // adTypeText
    stream.Charset = "UTF-8";
    stream.Open();
    stream.WriteText(htmlContent);
    stream.SaveToFile(tempFile, 2); // adSaveCreateOverWrite
    stream.Close();

    // 7. ブラウザで開く
    shell.Run("\"" + tempFile + "\"");

} catch (e) {
    var msg = "Error occurred:\n" +
              "Message: " + e.message + "\n" +
              "Description: " + e.description + "\n" +
              "Number: " + e.number;
    shell.Popup(msg, 0, "Error", 16);
}
