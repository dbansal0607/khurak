export type RecognitionResults = ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;

/** A browser recognition session re-emits the cumulative result list as interim words change. */
export class DictationResults {
  private consumed = 0;
  read(results: RecognitionResults) {
    const finalWords: string[] = [], interimWords: string[] = [];
    for (let i = this.consumed; i < results.length; i++) {
      const result = results[i];
      if (result.isFinal) {
        if (result[0].transcript.trim()) finalWords.push(result[0].transcript.trim());
        this.consumed = i + 1;
      } else {
        interimWords.push(result[0].transcript.trim());
      }
    }
    return { final: finalWords.join(" "), interim: interimWords.join(" ").trim() };
  }
}
