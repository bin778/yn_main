import Swiper from 'swiper';
import { Navigation, Scrollbar } from 'swiper/modules';

import { BOARD_SLIDER_CLASS } from './boardSliderConstants';

const SLIDER_SELECTOR = `.${BOARD_SLIDER_CLASS}`;
const SWIPER_CLASS = 'swiper';
const SWIPER_WRAPPER_CLASS = 'swiper-wrapper';
const SWIPER_SLIDE_CLASS = 'swiper-slide';
const NAV_CLASS = 'yn-slider__nav';
const NAV_PREV_CLASS = `${NAV_CLASS}--prev`;
const NAV_NEXT_CLASS = `${NAV_CLASS}--next`;
const NAV_DISABLED_CLASS = `${NAV_CLASS}--disabled`;
const NAV_LOCK_CLASS = `${NAV_CLASS}--lock`;
const FOOTER_CLASS = 'yn-slider__footer';
const SCROLLBAR_CLASS = 'yn-slider__scrollbar';
const COUNT_CLASS = 'yn-slider__count';
const SLIDE_GAP_PX = 12;
const MIN_IMAGES_FOR_NAVIGATION = 2;

const NAV_LABELS = {
  prev: '이전 이미지',
  next: '다음 이미지',
} as const;

type SwiperHost = HTMLElement & { swiper?: Swiper };

function createNavButton(doc: Document, modifierClass: string, label: string, symbol: string): HTMLButtonElement {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = `${NAV_CLASS} ${modifierClass}`;
  button.setAttribute('aria-label', label);
  button.textContent = symbol;
  return button;
}

function formatImageCount(count: number): string {
  return `총 ${count}장`;
}

function createFooter(doc: Document): { root: HTMLElement; scrollbar: HTMLElement; count: HTMLElement } {
  const root = doc.createElement('div');
  root.className = FOOTER_CLASS;

  const scrollbar = doc.createElement('div');
  scrollbar.className = SCROLLBAR_CLASS;

  const count = doc.createElement('div');
  count.className = COUNT_CLASS;

  root.append(scrollbar, count);
  return { root, scrollbar, count };
}

function wrapImagesInSlides(doc: Document, images: HTMLImageElement[]): HTMLElement {
  const wrapper = doc.createElement('div');
  wrapper.className = SWIPER_WRAPPER_CLASS;

  images.forEach(image => {
    const slide = doc.createElement('div');
    slide.className = SWIPER_SLIDE_CLASS;
    slide.append(image);
    wrapper.append(slide);
  });

  return wrapper;
}

export function hasBoardSliderInstance(slider: HTMLElement): boolean {
  return (slider as SwiperHost).swiper !== undefined;
}

/** Swiper가 만든 래퍼·버튼·인라인 스타일을 걷어내고 이미지만 직계 자식으로 되돌린다. */
export function destroyBoardSlider(slider: HTMLElement): void {
  (slider as SwiperHost).swiper?.destroy(true, true);

  const images = Array.from(slider.querySelectorAll('img'));
  slider.replaceChildren(...images);
  slider.className = BOARD_SLIDER_CLASS;
  slider.removeAttribute('style');
}

export function mountBoardSlider(slider: HTMLElement): Swiper | null {
  destroyBoardSlider(slider);

  const images = Array.from(slider.querySelectorAll('img'));
  if (images.length === 0) return null;

  const doc = slider.ownerDocument;
  const hasNavigation = images.length >= MIN_IMAGES_FOR_NAVIGATION;
  const prevButton = createNavButton(doc, NAV_PREV_CLASS, NAV_LABELS.prev, '‹');
  const nextButton = createNavButton(doc, NAV_NEXT_CLASS, NAV_LABELS.next, '›');

  const footer = createFooter(doc);

  slider.replaceChildren(wrapImagesInSlides(doc, images));
  if (hasNavigation) slider.append(prevButton, nextButton, footer.root);
  slider.classList.add(SWIPER_CLASS);

  footer.count.textContent = formatImageCount(images.length);

  const swiper = new Swiper(slider, {
    modules: [Navigation, Scrollbar],
    slidesPerView: 'auto',
    spaceBetween: SLIDE_GAP_PX,
    navigation: hasNavigation
      ? { prevEl: prevButton, nextEl: nextButton, disabledClass: NAV_DISABLED_CLASS, lockClass: NAV_LOCK_CLASS }
      : false,
    scrollbar: hasNavigation ? { el: footer.scrollbar, draggable: true } : false,
  });

  // 폭이 'auto'인 슬라이드는 이미지 로딩이 끝나야 실제 폭을 알 수 있다.
  images.forEach(image => {
    if (image.complete) return;
    image.addEventListener('load', () => swiper.update(), { once: true });
  });

  return swiper;
}

export function mountBoardSliders(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(SLIDER_SELECTOR).forEach(slider => {
    if (hasBoardSliderInstance(slider)) return;
    mountBoardSlider(slider);
  });
}

export function destroyBoardSliders(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(SLIDER_SELECTOR).forEach(destroyBoardSlider);
}

/** 저장용 HTML에서는 Swiper 래퍼를 제거하고 `<div class="yn-slider"><img>…</div>`만 남긴다. */
export function serializeBoardSliderHtml(html: string): string {
  if (!html.includes(BOARD_SLIDER_CLASS)) return html;

  const parsed = new DOMParser().parseFromString(html, 'text/html');
  parsed.querySelectorAll(SLIDER_SELECTOR).forEach(slider => {
    const cleanSlider = parsed.createElement('div');
    cleanSlider.className = BOARD_SLIDER_CLASS;
    cleanSlider.append(...Array.from(slider.querySelectorAll('img')));
    slider.replaceWith(cleanSlider);
  });

  return parsed.body.innerHTML;
}
