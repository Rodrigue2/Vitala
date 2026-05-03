/**
 * SecurityService.ts
 * Manages temporary bypass flags for the global app security lock.
 */

class SecurityService {
    private static instance: SecurityService;
    private backgroundTimestamp: number | null = null;
    private skipNextLock: boolean = false;

    private constructor() { }

    public static getInstance(): SecurityService {
        if (!SecurityService.instance) {
            SecurityService.instance = new SecurityService();
        }
        return SecurityService.instance;
    }

    /**
     * Records the current time when the app goes to background.
     */
    public onBackground(): void {
        this.backgroundTimestamp = Date.now();
        console.log('🛡️ [SECURITY] App backgrounded at:', this.backgroundTimestamp);
    }

    /**
     * Returns the number of seconds the app has been in background.
     */
    public getBackgroundDurationInSeconds(): number {
        if (!this.backgroundTimestamp) return 0;
        return (Date.now() - this.backgroundTimestamp) / 1000;
    }

    /**
     * Resets the background timer.
     */
    public clearBackgroundTimestamp(): void {
        this.backgroundTimestamp = null;
    }

    /**
     * Sets whether the next app state change should trigger the security lock.
     */
    public setSkipNextLock(value: boolean): void {
        this.skipNextLock = value;
        console.log('🛡️ [SECURITY] Skip next lock set to:', value);
    }

    /**
     * Checks if the security lock should be skipped and RESETS the flag.
     */
    public shouldSkipAndReset(): boolean {
        if (this.skipNextLock) {
            this.skipNextLock = false;
            return true;
        }
        return false;
    }
}

export default SecurityService.getInstance();
