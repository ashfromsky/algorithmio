interface CodePaneProps {
  filename: string
  lines: string[]
  activeLine: number
}

const TOKEN_RE =
  /(\/\/.*|#.*|\b(?:func|for|if|def|in|return)\b|\b(?:int)\b|\b(?:partition|medianOfThree|bubble_sort|len|range)\b|-?\b\d+\b)/g

function tokenClass(part: string): string {
  if (part.startsWith('//') || part.startsWith('#')) return 'text-[#66666E]'
  if (/^(func|for|if|def|in|return)$/.test(part)) return 'text-[#CFA987]'
  if (part === 'int') return 'text-[#AFA9BE]'
  if (/^(partition|medianOfThree|bubble_sort|len|range)$/.test(part)) return 'text-[#96B8AD]'
  if (/^-?\d+$/.test(part)) return 'text-[#C8B29A]'
  return 'text-[#E4E4E7]'
}

export function CodePane({ filename, lines, activeLine }: CodePaneProps) {
  return (
    <div className="border-t border-[#1A1A1E] bg-[#070708]">
      <div className="flex items-center justify-between border-b border-[#16161A] px-4 py-2">
        <span className="text-[12px] font-medium text-[#A1A1AA]">{filename}</span>
      </div>

      <pre className="m-0 overflow-x-auto px-2 py-2.5 font-mono text-[12px] leading-[1.72]">
        <code>
          {lines.map((line, index) => {
            const lineNumber = index + 1
            const isActive = lineNumber === activeLine
            const parts = line.split(TOKEN_RE)

            return (
              <div
                key={lineNumber}
                className={`flex items-center rounded-md px-2 transition-colors ${
                  isActive ? 'bg-[#1C1C21]' : 'bg-transparent'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-7 shrink-0 pr-3 text-right tabular-nums select-none ${
                    isActive ? 'text-[#A1A1AA]' : 'text-[#52525B]'
                  }`}
                >
                  {String(lineNumber).padStart(2, '0')}
                </span>
                <span className="whitespace-pre">
                  {parts.map((part, idx) => (
                    <span key={idx} className={tokenClass(part)}>
                      {part}
                    </span>
                  ))}
                </span>
              </div>
            )
          })}
        </code>
      </pre>
    </div>
  )
}
