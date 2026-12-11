const loadingText = "Preparing the stage";

export function WinnerStageLoading() {
    return (
        <main
            data-winner-stage-theme="launchpad"
            className="flex min-h-dvh items-center justify-center bg-background p-8 text-foreground"
        >
            <div className="text-center">
                <div className="mx-auto mb-6 h-1 w-24 bg-primary" aria-hidden="true" />
                <p role="status" className="font-display text-lg font-bold uppercase tracking-[0.22em] sm:text-2xl">
                    <span className="sr-only">{loadingText}</span>
                    <span aria-hidden="true" className="inline-flex">
                        {Array.from(loadingText).map((character, index) =>
                            character === " " ? (
                                <span key={loadingText.slice(0, index + 1)} className="inline-block w-[0.3em]">
                                    &nbsp;
                                </span>
                            ) : (
                                <span
                                    key={loadingText.slice(0, index + 1)}
                                    className="stage-wave-letter inline-block text-primary"
                                    style={{ animationDelay: `${index * 65}ms` }}
                                >
                                    {character}
                                </span>
                            ),
                        )}
                    </span>
                </p>
            </div>
        </main>
    );
}
