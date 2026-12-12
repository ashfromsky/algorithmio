import { useEffect, useRef } from 'react'

interface CodePaneProps {
  filename: string
  lines: string[]
  activeLine: number
  codeRef?: string
}

const TOKEN_RE =
  /(\/\/.*|#.*|\b(?:func|for|while|if|else|elif|def|in|return|let|const|fn|mut|pub|match|int|long|void|public|private|static|final|inline|size_t|int64_t|uint64_t|bool|var|export|function|break|continue)\b|-?\b\d+\b)/g

function tokenClass(part: string): string {
  if (part.startsWith('//') || part.startsWith('#')) return 'text-[#66666E]'
  if (
    /^(func|for|while|if|else|elif|def|in|return|let|const|fn|mut|pub|match|export|function|break|continue|public|private|static|final|inline)$/.test(
      part,
    )
  ) {
    return 'text-[#CFA987]'
  }
  if (/^(int|long|void|size_t|int64_t|uint64_t|bool|var)$/.test(part)) return 'text-[#AFA9BE]'
  if (/^-?\d+$/.test(part)) return 'text-[#C8B29A]'
  return 'text-[#E4E4E7]'
}

export function CodePane({ filename, lines, activeLine, codeRef }: CodePaneProps) {
  const preRef = useRef<HTMLPreElement>(null)
  const activeRowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = preRef.current
    const row = activeRowRef.current
    if (!container || !row) return
    const targetTop = row.offsetTop - container.clientHeight / 2 + row.clientHeight / 2
    container.scrollTop = Math.max(0, targetTop)
  }, [activeLine, filename])

  return (
    <div className="border-t border-[#1A1A1E] bg-[#070708]">
      <div className="flex items-center justify-between gap-2 border-b border-[#16161A] px-4 py-2">
        <span className="text-[12px] font-medium text-[#A1A1AA]">{filename}</span>
        {codeRef ? (
          <span className="truncate font-mono text-[11px] text-[#71717A]">{codeRef}</span>
        ) : null}
      </div>

      <pre
        ref={preRef}
        className="relative m-0 max-h-[320px] overflow-auto px-2 py-2.5 font-mono text-[12px] leading-[1.68]"
      >
        <code>
          {lines.map((line, index) => {
            const lineNumber = index + 1
            const isActive = lineNumber === activeLine
            const parts = line.split(TOKEN_RE)

            return (
              <div
                key={lineNumber}
                ref={isActive ? activeRowRef : undefined}
                className={`flex items-center rounded-md px-2 transition-colors ${
                  isActive ? 'bg-[#1C1C21]' : 'bg-transparent'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-7 shrink-0 pr-3 text-right tabular-nums select-none ${
                    isActive ? 'text-[#E4E4E7]' : 'text-[#52525B]'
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
