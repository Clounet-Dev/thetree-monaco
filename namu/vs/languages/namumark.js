/*
 * NamuMark Language Definition for monaco-editor
 * Copyright (C) 2019 umanle S.R.L.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */
const VideoUrls = {
    youtube: id => `https://www.youtube.com/watch?v=${id}`,
    nicovideo: id => `https://www.nicovideo.jp/watch/${id}`,
    navertv: id => `https://tv.naver.com/v/${id}`,
    kakaotv: id => `https://tv.kakao.com/v/${id}`
};

function unescape(text) {
    return text.replace(/\\(.)/g, '$1');
}

function wikiUrl(target, currentDocument) {
    const anchorIndex = target.search(/(?<!\\)#/);
    let name = unescape(anchorIndex < 0 ? target : target.slice(0, anchorIndex)).trim();
    const anchor = anchorIndex < 0 ? '' : target.slice(anchorIndex + 1);
    if(/^:(파일|분류):/.test(name)) name = name.slice(1);
    if(name.startsWith('../')) {
        const parent = currentDocument.split('/').slice(0, -1).join('/');
        const child = name.slice(3);
        name = [parent, child].filter(Boolean).join('/') || currentDocument;
    }
    else if(name.startsWith('/')) name = currentDocument + name;
    else if(!name) name = currentDocument;
    if(!name) return null;
    return {
        name,
        url: `${window.location.origin}/w/${encodeURIComponent(name).replace(/%2F/g, '/')}${anchor ? `#${encodeURIComponent(anchor)}` : ''}`
    };
}

export default function(monaco, context) {
    monaco.languages.register({
        id: 'namumark',
        aliases: [
            'namumark',
            'Namumark',
            'NamuMark'
        ]
    });
    monaco.languages.setLanguageConfiguration('namumark', {
        comments: {
            lineComment: '##'
        },
        brackets: [
            ['{{{', '}}}'],
            ['[', ']'],
            ['(', ')'],
        ],
        surroundingPairs: [
            ['{', '}'],
            ['[', ']'],
            ['(', ')'],
            ['\'', '\''],
            ['~', '~'],
            ['-', '-'],
            ['_', '_'],
            ['^', '^'],
            [',', ','],
        ],
        autoClosingPairs: [
            {open: '{', close: '}'},
            {open: '[', close: ']'},
            {open: '(', close: ')'},
            {open: '~~', close: '~~'},
            {open: '--', close: '--'},
            {open: '__', close: '__'},
            {open: '^^', close: '^^'},
            {open: ',,', close: ',,'},
        ],
        wordPattern: /(-?\d*\.\d\w*)|([^`~!@#%^&*()\-=+[{\]}\\|;:'",.<>/?\s]+)/g,
    });
    monaco.languages.registerLinkProvider('namumark', {
        provideLinks(model) {
            const links = [];
            const currentDocument = context.document();
            const add = (line, column, target, url, tooltip) => links.push({
                range: new monaco.Range(line, column, line, column + target.length),
                url,
                tooltip
            });
            for(let line = 1; line <= model.getLineCount(); line++) {
                const content = model.getLineContent(line);
                if(!content.includes('[') || content.startsWith('##')) continue;
                for(const match of content.matchAll(/\[\[((?:[^\\|\]]|\\.)+)/g)) {
                    const target = match[1];
                    const column = match.index + 3;
                    if(/^(?:https?|ftp):\/\//i.test(target)) {
                        add(line, column, target, unescape(target), unescape(target));
                        continue;
                    }
                    const wiki = wikiUrl(target, currentDocument);
                    if(wiki) add(line, column, target, wiki.url, wiki.name);
                }
                for(const match of content.matchAll(/\[(include|youtube|nicovideo|navertv|kakaotv)\(((?:[^\\,]|\\.)+?)(?=,|\)\])/gi)) {
                    const type = match[1].toLowerCase();
                    const target = match[2];
                    const column = match.index + match[1].length + 3;
                    if(type !== 'include') {
                        const id = encodeURIComponent(target.trim());
                        add(line, column, target, VideoUrls[type](id), `${type}:${target}`);
                        continue;
                    }
                    const wiki = wikiUrl(target, currentDocument);
                    if(wiki) add(line, column, target, wiki.url, wiki.name);
                }
            }
            return { links };
        }
    });
    monaco.languages.registerCompletionItemProvider('namumark', {
        triggerCharacters: ['[', ':'],
        provideCompletionItems(model, position) {
            const content = model.getLineContent(position.lineNumber);
            const opened = content.slice(0, position.column - 1).match(/\[\[([^[\]|]*)$/);
            if(!opened) return { suggestions: [] };
            const typed = opened[1];
            const closing = content.slice(position.column - 1).match(/^\]{0,2}/)[0];
            const range = new monaco.Range(position.lineNumber, position.column - typed.length, position.lineNumber, position.column + closing.length);
            const item = (label, prefix, sample, kind) => ({
                label: context.text(label),
                detail: `[[${prefix}${context.text(sample)}]]`,
                filterText: typed || context.text(label),
                insertText: `${prefix}\${1:${context.text(sample)}}]]`,
                insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                kind,
                range
            });
            const suggestions = [];
            if(!typed) suggestions.push(item('suggestDocument', '', 'documentName', monaco.languages.CompletionItemKind.Reference));
            if(':파일:'.startsWith(typed)) suggestions.push(item('suggestFile', ':파일:', 'fileNameSample', monaco.languages.CompletionItemKind.File));
            return { suggestions };
        }
    });
    monaco.languages.setMonarchTokensProvider('namumark', {
        defaultToken: '',
        tokenPostfix: '.namumark',
        escapes: /\\./,
        tokenizer: {
            root: [
                /* escapes */
                [/@escapes/, 'string.escape'],

                /* 문단 */
                [/^(={1,6})(#?)(\s.+\s)(#?)(\1)(\s*)$/, 'keyword'],

                /* 주석 */
                [/^##.*/, 'comment'],

                /* 인용문 */
                [/^\s*>+/, 'comment'],

                /* 수평줄 */
                [/^\s*-{4,9}\s*$/, 'meta.separator'],

                /* 링크 */
                [/\[{2}/, {token: 'delimiter', bracket: '@open', next: '@link'}],
                [/\]{2}/, {token: 'delimiter', bracket: '@close'}],

                /* 각주 */
                [/(\[)(\*)/, ['delimiter', {token: 'comment', bracket: '@open', next: '@reference'}]],

                /* 매크로 */
                [/\[/, {token: 'delimiter', bracket: '@open', next: '@macro'}],
                [/\]/, {token: 'delimiter', bracket: '@close'}],

                /* code */
                [/(\{{3})(\#\!)(\w+)/, {
                    cases: {
                        '$3==syntax': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeSyntax.$3', bracket: '@open'}],
                        '$3==html': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWithType.$3', nextEmbedded: 'html', bracket: '@open'}],
                        '$3==latex': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWithType.$3', nextEmbedded: 'latex', bracket: '@open'}],
                        '$3==wiki': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWikiAttributes', bracket: '@open'}],
                        '$3==folding': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWikiAttributes', bracket: '@open'}],
                        '$3==if': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWiki.$3', bracket: '@open'}],
                        '$3==style': ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWithType.$3', nextEmbedded: 'css', bracket: '@open'}],
                        '@default': ['keyword', 'white', {token: 'white', next: '@code', bracket: '@open'}],
                    }
                }],
                [/(\{{3})(\+|\-)([0-9]+)/, ['keyword', 'delimiter', {token: 'attribute.value', next: '@codeWiki', bracket: '@open'}]],
                [/(\{{3})(#)((?:aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen|[0-9a-f]{6}|[0-9a-f]{3})(?:,#?\w+)?)(\s)/i, ['keyword', 'attribute.value', {token: 'attribute.value', next: '@codeWiki', bracket: '@open'}, 'white']],
                [/\{{3}/, {token: 'keyword', next: '@code', bracket: '@open'}],
                [/\}{3}/, {token: 'keyword', bracket: '@close'}],

                /* 기타 텍스트 속성 */
                [/\'{3}/, {
                    cases: {
                        '$S2==strong': {token: 'strong', next: '@pop', bracket: '@close'},
                        '@default': {token: 'strong', next: '@root.strong', bracket: '@open'},
                    }
                }],
                [/\'{2}/, {
                    cases: {
                        '$S2==emphasis': {token: 'emphasis', next: '@pop', bracket: '@close'},
                        '@default': {token: 'emphasis', next: '@root.emphasis', bracket: '@open'},
                    }
                }],
                [/[^\\=#>\-[\]{}']+(?=.)/, {token: '$S2'}],
                [/.$/, {
                    cases: {
                        '$S2==strong': {token: '$S2', next: '@pop', bracket: '@close'},
                        '$S2==emphasis': {token: '$S2', next: '@pop', bracket: '@close'},
                        '@default': {token: 'white'},
                    }
                }],
                [/./, {token:'$S2'}],
            ],
            reference: [
                [/\s+/, {token: 'white', next: '@referenceContent'}],
                [/\]/, {token: 'delimiter', next: '@pop', bracket: '@close'}],
                [/./, 'attribute.value'],
            ],
            referenceContent: [
                [/\]/, {token: '@rematch', next: '@pop', bracket: '@close'}],
                {include: '@root'}
            ],
            macro: [
                [/@escapes/, 'string.escape'],
                [/\]/, {token: 'delimiter', next: '@pop', bracket: '@close'}],
                [/\(/, {token: 'delimiter', next: '@macroArguments', bracket: '@open'}],
                [/\)/, {token: 'delimiter', bracket: '@close'}],
                [/math/, {token: 'tag', next: '@macroArgumentWithType.latex'}],
                [/date|br|include|목차|tableofcontents|각주|footnote|pagecount|age|dday|ruby|anchor|math|clearfix|vote|youtube|navertv|kakaotv|nicovideo/i, 'tag'],
                [/./, 'invalid'],
            ],
            macroArgumentWithType: [
                [/\(/, {token: 'delimiter', next: '@macroEmbedded', nextEmbedded: '$S2', bracket: '@open'}],
                [/\)\]/, {token: '@rematch', next: '@pop', bracket: '@close'}],
            ],
            macroEmbedded: [
                [/\)\]/, {token: '@rematch', next: '@pop', nextEmbedded: '@pop', bracket: '@close'}],
            ],
            macroArguments: [
                [/@escapes/, 'string.escape'],
                [/\)\]/, {token: '@rematch', next: '@pop', bracket: '@close'}],
                [/=/, {token: 'delimiter', next: '@macroArgumentsItem'}],
                [/,/, {token: 'delimiter'}],
                [/./, 'attribute.name'],
            ],
            macroArgumentsItem: [
                [/@escapes/, 'string.escape'],
                [/\)/, {token: '@rematch', next: '@pop'}],
                [/,/, {token: 'delimiter', next: '@pop'}],
                [/./, 'attribute.value'],
            ],
            link: [
                [/@escapes/, 'string.escape'],
                [/\]{2}/, {token: '@rematch', next: '@pop', bracket: '@close'}],
                [/\|/, {token: 'delimiter', next: '@linkText'}],
                [/[^\\\|\]]+/, 'string.link'],
            ],
            linkText: [
                [/\[{2}/, {token: 'delimiter', bracket: '@open', next: '@link'}],
                [/\]{2}/, {token: '@rematch', next: '@pop', bracket: '@close'}],
                {include: '@root'}
            ],
            code: [
                [/\{{3}/, {token: 'white', next: '@codeInDepth', bracket: '@open'}],
                [/\}{3}/, {token: '@rematch', next: '@pop', bracket: '@close'}],
                [/[^{}]+/, ''],
            ],
            codeInDepth: [
                [/\{{3}/, {token: 'white', next: '@codeInDepth', bracket: '@open'}],
                [/\}{3}/, {token: 'white', next: '@pop', bracket: '@close'}],
                [/[^{}]+/, ''],
            ],
            codeSyntax: [
                [/\s+(\w+)/, {
                    cases: {
                        '@default': {token: 'attribute.value', next: '@codeWithType.$1', nextEmbedded: '$1'}
                    }
                }],
                [/\}{3}/, {token: '@rematch', next: '@pop'}],
            ],
            codeWikiAttributes: [
                [/\}{3}/, {token: '@rematch', next: '@pop'}],
                [/(\w+)(\=)(\")([^\"]*?|@escapes)(\")(\s*)$/, ['attribute.name', 'white', 'white', 'attribute.value', {token: 'white', next: '@codeWiki'}, 'white']],
                [/(\w+)(\=)(\')([^\']*?|@escapes)(\')(\s*)$/, ['attribute.name', 'white', 'white', 'attribute.value', {token: 'white', next: '@codeWiki'}, 'white']],
                [/(\w+)(\=)(\")([^\"]*?|@escapes)(\")/, ['attribute.name', 'white', 'white', 'attribute.value', 'white']],
                [/(\w+)(\=)(\')([^\']*?|@escapes)(\')/, ['attribute.name', 'white', 'white', 'attribute.value', 'white']],
                [/.$/, {token: 'invalid', next: '@codeWiki'}],
                [/./, 'invalid'],
            ],
            codeWiki: [
                [/\}{3}/, {token: '@rematch', next: '@pop'}],
                {include: '@root'}
            ],
            codeWithType: [
                [/\}{3}/, {token: '@rematch', next: '@pop', nextEmbedded: '@pop'}],
            ]
        }
    });
}
