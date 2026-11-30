import type { Editor as TinyMceEditor } from 'tinymce';

import { hasBoardSliderInstance, mountBoardSlider, serializeBoardSliderHtml } from '../../../lib/boardSlider';
import { BOARD_SLIDER_CLASS } from '../../../lib/boardSliderConstants';

export const BOARD_SLIDER_BUTTON_NAME = 'ynslider';

const MIN_SLIDER_IMAGES = 2;
const SLIDER_REFRESH_EVENTS = 'init SetContent Undo Redo';

const SLIDER_MESSAGES = {
  tooltip: '이미지 슬라이드',
  minImages: `이미지를 ${MIN_SLIDER_IMAGES}장 이상 선택해 주세요.`,
  uploadFailed: '이미지 슬라이드 업로드에 실패했습니다.',
} as const;

type UploadImage = (file: File) => Promise<string>;

function pickImageFiles(): Promise<File[]> {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.addEventListener('change', () => resolve(Array.from(input.files ?? [])), { once: true });
    input.addEventListener('cancel', () => resolve([]), { once: true });
    input.click();
  });
}

function buildSliderHtml(editor: TinyMceEditor, urls: string[]): string {
  const images = urls.map(url => `<img src="${editor.dom.encode(url)}" alt="">`).join('');
  return `<div class="${BOARD_SLIDER_CLASS}">${images}</div>`;
}

function refreshSliders(editor: TinyMceEditor): void {
  editor.undoManager.ignore(() => {
    editor
      .getBody()
      .querySelectorAll<HTMLElement>(`.${BOARD_SLIDER_CLASS}`)
      .forEach(slider => {
        if (hasBoardSliderInstance(slider)) return;
        mountBoardSlider(slider);
        slider.setAttribute('contenteditable', 'false');
      });
  });
}

function notifyError(editor: TinyMceEditor, message: string): void {
  editor.notificationManager.open({ text: message, type: 'error', timeout: 4000 });
}

async function insertSliderFromFiles(editor: TinyMceEditor, uploadImage: UploadImage): Promise<void> {
  const files = (await pickImageFiles()).filter(file => file.type.startsWith('image/'));
  if (files.length === 0) return;
  if (files.length < MIN_SLIDER_IMAGES) {
    notifyError(editor, SLIDER_MESSAGES.minImages);
    return;
  }

  editor.setProgressState(true);
  try {
    const urls = await Promise.all(files.map(uploadImage));
    editor.insertContent(buildSliderHtml(editor, urls));
  } catch (error) {
    console.error(SLIDER_MESSAGES.uploadFailed, error);
    notifyError(editor, error instanceof Error ? error.message : SLIDER_MESSAGES.uploadFailed);
  } finally {
    editor.setProgressState(false);
  }
}

export function registerBoardSlider(editor: TinyMceEditor, uploadImage: UploadImage | undefined): void {
  editor.on(SLIDER_REFRESH_EVENTS, () => refreshSliders(editor));

  editor.on('GetContent', event => {
    if (event.format !== 'html') return;
    event.content = serializeBoardSliderHtml(event.content);
  });

  if (!uploadImage) return;

  editor.ui.registry.addButton(BOARD_SLIDER_BUTTON_NAME, {
    icon: 'gallery',
    tooltip: SLIDER_MESSAGES.tooltip,
    onAction: () => {
      void insertSliderFromFiles(editor, uploadImage);
    },
  });
}
