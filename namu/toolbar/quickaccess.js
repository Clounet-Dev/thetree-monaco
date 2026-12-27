/*
 * QuickAccess for monaco/namumark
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
export function QuickAccess(TargetEditor, monaco) {
    if(!TargetEditor) throw new Error('Invalid target element');

    this.apply = function(describer) {
        const { bracket } = describer || {};
        if(!bracket) throw new TypeError('A bracket is required');
        const open = typeof bracket === 'string' ? bracket : bracket.open;
        const close = typeof bracket === 'string' ? bracket : bracket.close;
        const model = TargetEditor.getModel();
        const operations = TargetEditor.getSelections().map(selection => ({
            range: selection,
            text: open + model.getValueInRange(selection) + close
        }));

        TargetEditor.focus();
        TargetEditor.pushUndoStop();
        TargetEditor.executeEdits('quickaccess', operations, inverse => inverse.map(({ range }) => new monaco.Selection(
            range.startLineNumber,
            range.startColumn + open.length,
            range.endLineNumber,
            range.endColumn - close.length
        )));
        TargetEditor.pushUndoStop();
    };
}
