/**
 * GML Dialogue Matching Logic
 * 
 * This module provides intelligent matching between French and English GML dialogue files
 * by parsing each file according to its structure and matching dialogues based on
 * unique identifiers (Line Index since files are synced).
 */
import fs from 'fs';
import path from 'path';
// Sprite Mappings
const SPRITE_MAP = {
    // CHARA (scr_charface)
    'char_0': 'spr_chara_neutral.webp',
    'char_1': 'spr_chara_cheer.webp', // Smile/Happy
    'char_2': 'spr_chara_confused.webp',
    'char_3': 'spr_chara_sad.webp',
    'char_4': 'spr_chara_surprised.webp',
    'char_5': 'spr_chara_left_upset.webp', // Side upset
    'char_6': 'spr_chara_annoy.webp',
    'char_7': 'spr_chara_panic.webp',
    'char_8': 'spr_chara_creep.webp',
    'char_F': 'spr_chara_cheeky.webp',
    // CLOVER (scr_cloface)
    'clo_0': 'spr_clover_neutral.webp',
    'clo_1': 'spr_clover_cheer.webp',
    'clo_2': 'spr_clover_confused.webp',
    'clo_3': 'spr_clover_sad.webp',
    'clo_4': 'spr_clover_shock.webp',
    'clo_5': 'spr_clover_mad.webp',
    'clo_6': 'spr_clover_uh.webp',
    'clo_7': 'spr_clover_losingit.webp',
    'clo_8': 'spr_clover_pity.webp',
    'clo_9': 'spr_clover_think.webp'
};
function resolveSprite(scriptStr) {
    if (!scriptStr) return '';
    // Parse script string: scr_charface(0, 0) or scr_cloface(2, "F")
    const match = scriptStr.match(/scr_(char|clo)face\(([^,]+)(?:,\s*"?([^")]+)"?)?\)/);
    if (!match) return '';
    const type = match[1]; // "char" or "clo"
    // arg2 might be optional or different syntax
    const arg1 = match[2];
    const arg2 = match[3];
    // Usually the second arg is the expression index if first arg is ID?
    // Or charface(ID, expression).
    // Let's assume the LAST argument is the expression identifier.
    const expression = arg2 !== undefined ? arg2 : arg1;
    // Clean identifier
    const cleanExpr = expression.replace(/['"\s]/g, '');
    // Try explicit map
    const key = `${type}_${cleanExpr}`;
    if (SPRITE_MAP[key]) return SPRITE_MAP[key];
    // Fallbacks
    if (type === 'char') return 'spr_chara_neutral.webp';
    if (type === 'clo') return 'spr_clover_neutral.webp';
    return '';
}
/**
 * Determine text color class based on typer or content codes
 */
function determineColorMode(typer, content) {
    // 1. Content Overrides (\R, \Y, etc)
    if (content.includes('\\R')) return 'red';
    if (content.includes('\\Y')) return 'yellow';
    if (content.includes('\\G')) return 'green';
    // 2. Typer Defaults
    // Typer 5 is often Flowey/System (sometimes yellow implies system)
    // Typer 2 usually clean text
    // Adjust as known
    if (typer === '5' || typer === 5) return 'yellow'; // Save points often use 5?
    return '';
}
/**
 * Parse a GML file and extract all dialogue blocks with their context
 * Returns array of blocks with room, context info, and unique identifiers
 */
async function parseGMLFile(filePath, filename) {
    let content;
    try {
        content = await fs.promises.readFile(filePath, 'utf8');
    } catch {
        return [];
    }
    const lines = content.split(/\r?\n/); // Handle CRLF
    // Extract monster name from filename
    // e.g. gml_Object_obj_aaron_Alarm_6.gml -> AARON
    const nameMatch = filename.match(/obj_([a-z0-9_]+?)(?:_Alarm|_Step|_Other|_Create|_Draw|_Collision|$)/i);
    const monsterName = nameMatch ? nameMatch[1].toUpperCase().replace(/_/g, ' ') : 'MONSTER';
    const blocks = [];
    let currentRoom = "GLOBAL";
    let currentBlock = null;
    let blockCounter = {}; // Counter per room for block sequence
    // Track condition context for unique identification
    let conditionStack = [];
    // Track most recent sprite set
    let currentSprite = '';
    let currentTyper = 5; // Default typer
    let currentBubbleSprite = ''; // Track bubble shape
    // Detect if this is an Alarm_6 script (usually combat dialogue)
    const isCombatDialogue = filename.includes('Alarm_6') || filename.includes('Step_0') && (content.includes('blcon') || content.includes('msg'));
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        // Room detection from switch case
        // Also resets sprite state as cases are usually independent
        const caseMatch = line.match(/case\s+(.+):/);
        if (caseMatch) {
            // If it looks like a room, update currentRoom
            if (caseMatch[1].startsWith('room_')) {
                currentRoom = caseMatch[1];
                blockCounter[currentRoom] = blockCounter[currentRoom] || 0;
            }
            // ALWAYS reset context on a new case
            conditionStack = [];
            currentSprite = '';
            currentBubbleSprite = '';
        }
        // Major Control Flow Reset (Fix for Objects/Battles like Froggit)
        // If we see 'if (global.mnfight ...)' etc, it's likely a new distinct block
        if (line.match(/^if\s*\(global\.(myfight|mnfight|typer)\s*==/)) {
            currentSprite = '';
            currentBubbleSprite = '';
            // Also push the current block if one exists, to isolate bubbles
            if (currentBlock) {
                blocks.push(currentBlock);
                currentBlock = null;
            }
        }
        // Room detection from if statement
        const ifRoomMatch = line.match(/if\s*\(room\s*==\s*(room_\w+)/);
        if (ifRoomMatch) {
            currentRoom = ifRoomMatch[1];
            blockCounter[currentRoom] = blockCounter[currentRoom] || 0;
        }
        // Track condition contexts (for unique block identification)
        const ifMatch = line.match(/if\s*\(([^)]+)\)/);
        if (ifMatch && !line.includes('global.msg')) {
            conditionStack.push(ifMatch[1].substring(0, 50));
        }
        if (line === '}' && conditionStack.length > 0) {
            conditionStack.pop();
        }
        // Sprite detection
        // Matches scr_charface(id, expression) or scr_cloface(...)
        const faceMatch = line.match(/scr_(char|clo)face\([^)]+\)/);
        if (faceMatch) {
            currentSprite = resolveSprite(faceMatch[0]);
        }
        // Bubble detection - Catching more variants like wdflowey, wideslave, etc.
        const blconMatch = line.match(/obj_blcon(sm|wd|above|below|tiny|wdflowey|wideslave)/i);
        if (blconMatch) {
            let type = blconMatch[1].toLowerCase();
            // Normalize variants
            if (type === 'wdflowey') type = 'wd';
            if (type === 'wideslave') type = 'wd';
            currentBubbleSprite = 'spr_blcon' + type + '.webp';
            // Backfill the bubble sprite to recent messages in the current block
            // This handles cases where obj_blcon is created AFTER the global.msg lines
            if (currentBlock) {
                currentBlock.bubbles.forEach(b => {
                    const typedB = b;
                    if (!typedB.bubbleSprite) typedB.bubbleSprite = currentBubbleSprite;
                });
            }
        }
        // Bubble Sprite Override
        const spriteOverrideMatch = line.match(/(?:blcon|obj_blcon[a-z0-9_]*)\.sprite_index\s*=\s*(spr_blcon[a-zA-Z0-9_]*)/);
        if (spriteOverrideMatch) {
            currentBubbleSprite = spriteOverrideMatch[1] + '.webp';
        }
        // Typer detection
        const typerMatch = line.match(/global\.typer\s*=\s*(\d+)/);
        if (typerMatch) {
            currentTyper = parseInt(typerMatch[1]) || 0;
        }
        // Face Choice Reset detection
        // global.facechoice = 0; means no sprite
        const faceChoiceMatch = line.match(/global\.facechoice\s*=\s*0|global\.facechoice\s*=\s*obj_face_[a-z0-9_]+/);
        if (faceChoiceMatch && !line.includes('obj_face_')) { // Real reset
            currentSprite = '';
            currentBubbleSprite = '';
        }
        // Dialogue line detection
        const msgMatch = line.match(/global\.msg\[(\d+)\]\s*=\s*"(.*)"/);
        if (msgMatch) {
            const msgIndex = msgMatch[1];
            const content = msgMatch[2];
            if (currentBlock === null || line.match(/global\.msg\[0\]\s*=/)) {
                // Push old block if it exists and had dialogues
                if (currentBlock && currentBlock.bubbles.length > 0) {
                    blocks.push(currentBlock);
                }
                // Start new block
                blockCounter[currentRoom] = (blockCounter[currentRoom] || 0) + 1; // Ensure counter is incremented for new block
                currentBlock = {
                    id: `${filename}-${currentRoom}-${blockCounter[currentRoom]}`,
                    filename: filename,
                    monsterName: monsterName,
                    room: currentRoom,
                    blockSeq: blockCounter[currentRoom],
                    startLineIndex: i, // Critical for sync matching
                    conditionContext: conditionStack.join('|'),
                    conditions: [...conditionStack],
                    /** @type {any[]} */
                    bubbles: []
                };
            }
            // Determine color
            const colorMode = determineColorMode(currentTyper, content);
            // REFINEMENT: If a line starts with '*' (possibly escaped like \* or prefixed with codes like \R*), 
            // it's usually a standard UI box (Check/Stats) even if a bubble was defined earlier.
            let effectiveBubble = currentBubbleSprite;
            // Aggressive check for Undertale bullet points/starters
            const startsWithStar = content.trim().match(/^[\\/]*[\w\d]*[*]/);
            if (startsWithStar) {
                effectiveBubble = ''; // Force standard box
            }
            let speaker = monsterName;
            const sprLower = (currentSprite || '').toLowerCase();
            if (sprLower.includes('chara')) {
                speaker = 'CHARA';
            } else if (sprLower.includes('clover')) {
                speaker = 'CLOVER';
            } else if (sprLower.includes('flowey')) {
                speaker = 'FLOWEY';
            } else if (sprLower.includes('sans')) {
                speaker = 'SANS';
            } else if (sprLower.includes('papyrus')) {
                speaker = 'PAPYRUS';
            } else if (sprLower.includes('toriel')) {
                speaker = 'TORIEL';
            } else if (sprLower.includes('asgore')) {
                speaker = 'ASGORE';
            } else if (sprLower.includes('undyne')) {
                speaker = 'UNDYNE';
            } else if (sprLower.includes('alphys')) {
                speaker = 'ALPHYS';
            } else if (sprLower.includes('mettaton')) {
                speaker = 'METTATON';
            }
            currentBlock.bubbles.push({
                lineIndex: i,
                msgIndex: msgIndex,
                content: content,
                speaker: speaker,
                sprite: currentSprite, // Attach last seen face command
                bubbleSprite: effectiveBubble, // Attach last seen bubble type
                colorMode: colorMode,
                signature: createSignature(content)
            });
            // End of block detection
            // We NO LONGER clear currentBlock on /% because obj_blcon might come after it.
            // It will be pushed and cleared at the next reset boundary or end of file.
            if (content.includes('/%')) {
                // Just mark end of a logic chain if needed, but we keep accumulating in currentBlock
                // so we can backfill bubbles.
            }
        }
        // End of structural block
        else if (currentBlock && (line.startsWith('break;') || line === '}')) {
            if (currentBlock.bubbles.length > 0) {
                blocks.push(currentBlock);
            }
            currentBlock = null;
        }
    }
    if (currentBlock && currentBlock.bubbles.length > 0) {
        blocks.push(currentBlock);
    }
    return blocks;
}
/**
 * Create a signature from content for fuzzy matching
 * Removes special characters and keeps core text
 */
function createSignature(content) {
    return content
        .replace(/\\E\d/g, '')     // Remove emotes
        .replace(/\^./g, '')        // Remove delays
        .replace(/&/g, '')          // Remove line breaks
        .replace(/\/%%/g, '')       // Remove end markers
        .replace(/\/%/g, '')
        .replace(/\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/[*]/g, '')        // Remove asterisks
        .trim()
        .toLowerCase()
        .substring(0, 30);          // First 30 chars as signature
}
/**
 * Match French and English blocks assuming strict 1:1 structural alignment.
 * Uses Line Index as the primary key since files are synced.
 */
function matchBlocks(frenchBlocks, englishBlocks) {
    if (!englishBlocks || englishBlocks.length === 0) return;
    const allFrenchBubbles = frenchBlocks.flatMap(b => b.bubbles);
    const allEnglishBubbles = englishBlocks.flatMap(b => b.bubbles);
    // 1. Authoritative Flat Bubble 1:1 Alignment when total bubble counts match
    if (allFrenchBubbles.length === allEnglishBubbles.length && allFrenchBubbles.length > 0) {
        allFrenchBubbles.forEach((fbub, idx) => {
            const ebub = allEnglishBubbles[idx];
            if (ebub) {
                fbub.englishContent = ebub.content;
                if (!fbub.sprite && ebub.sprite) fbub.sprite = ebub.sprite;
                if (!fbub.bubbleSprite && ebub.bubbleSprite) fbub.bubbleSprite = ebub.bubbleSprite;
                if (!fbub.speaker && ebub.speaker) fbub.speaker = ebub.speaker;
            }
        });
        return;
    }
    // 2. Authoritative 1:1 Alignment when block counts match
    if (frenchBlocks.length === englishBlocks.length) {
        frenchBlocks.forEach((fb, bIdx) => {
            const eb = englishBlocks[bIdx];
            fb.bubbles.forEach((bub, idx) => {
                const ebub = (bub.msgIndex !== undefined)
                    ? (eb.bubbles.find(b => b.msgIndex === bub.msgIndex) || eb.bubbles[idx])
                    : eb.bubbles[idx];
                if (ebub) {
                    bub.englishContent = ebub.content;
                    if (!bub.sprite && ebub.sprite) bub.sprite = ebub.sprite;
                    if (!bub.bubbleSprite && ebub.bubbleSprite) bub.bubbleSprite = ebub.bubbleSprite;
                    if (!bub.speaker && ebub.speaker) bub.speaker = ebub.speaker;
                }
            });
        });
        return;
    }
    // 2. Tolerance & Room-based Fallback for differing block counts
    const engByLine = {};
    englishBlocks.forEach(b => {
        engByLine[b.startLineIndex] = b;
    });
    frenchBlocks.forEach(fb => {
        let matchedBlock = null;
        // Exact Line Match
        if (engByLine[fb.startLineIndex]) {
            matchedBlock = engByLine[fb.startLineIndex];
        }
        // Tolerance Match (+/- 15 lines)
        if (!matchedBlock) {
            for (let offset = -15; offset <= 15; offset++) {
                const targetLine = fb.startLineIndex + offset;
                if (engByLine[targetLine] && engByLine[targetLine].room === fb.room) {
                    matchedBlock = engByLine[targetLine];
                    break;
                }
            }
        }
        // Sequential Match
        if (!matchedBlock) {
            const candidate = englishBlocks.find(eb =>
                eb.room === fb.room && eb.blockSeq === fb.blockSeq
            );
            if (candidate) matchedBlock = candidate;
        }
        // Apply Match
        if (matchedBlock) {
            fb.bubbles.forEach((bub, idx) => {
                const ebub = (bub.msgIndex !== undefined)
                    ? (matchedBlock.bubbles.find(b => b.msgIndex === bub.msgIndex) || matchedBlock.bubbles[idx])
                    : matchedBlock.bubbles[idx];
                if (ebub) {
                    bub.englishContent = ebub.content;
                    if (!bub.sprite && ebub.sprite) bub.sprite = ebub.sprite;
                    if (!bub.bubbleSprite && ebub.bubbleSprite) bub.bubbleSprite = ebub.bubbleSprite;
                }
            });
        }
    });
    // 3. Fallback for differing bubble counts
    if (allEnglishBubbles.length > 0) {
        allFrenchBubbles.forEach((fbub, idx) => {
            if (fbub.englishContent === undefined) {
                const ratio = idx / allFrenchBubbles.length;
                const targetEngIdx = Math.min(allEnglishBubbles.length - 1, Math.round(ratio * allEnglishBubbles.length));
                const ebub = allEnglishBubbles[targetEngIdx];
                if (ebub) {
                    fbub.englishContent = ebub.content;
                    if (!fbub.sprite && ebub.sprite) fbub.sprite = ebub.sprite;
                    if (!fbub.bubbleSprite && ebub.bubbleSprite) fbub.bubbleSprite = ebub.bubbleSprite;
                }
            }
        });
    }
}
function matchByContent(frenchBlocks, englishBlocks) {
    // Deprecated
}
export {
    parseGMLFile,
    matchBlocks,
    matchByContent,
    createSignature
};
