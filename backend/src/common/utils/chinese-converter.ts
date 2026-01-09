import * as OpenCC from 'opencc-js';

/**
 * 简繁体转换工具类
 */
export class ChineseConverter {
  private static s2tConverter = OpenCC.Converter({ from: 'cn', to: 'tw' });
  private static t2sConverter = OpenCC.Converter({ from: 'tw', to: 'cn' });

  /**
   * 简体转繁体
   * @param text 简体文本
   * @returns 繁体文本
   */
  static s2t(text: string): string {
    if (!text) return text;
    return this.s2tConverter(text);
  }

  /**
   * 繁体转简体
   * @param text 繁体文本
   * @returns 简体文本
   */
  static t2s(text: string): string {
    if (!text) return text;
    return this.t2sConverter(text);
  }

  /**
   * 判断是否包含简体字 (简单判断，不一定完全准确，但可用于启发式搜索)
   * 如果转换后的繁体与原文本不同，则认为原文本包含简体
   */
  static isSimplified(text: string): boolean {
    if (!text) return false;
    return this.s2t(text) !== text;
  }
}
