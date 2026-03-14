/**
 * SecurityService.ts
 * Manages temporary bypass flags for the global app security lock.
 */

class SecurityService {
    private static instance: SecurityService;
    private skipNextLock: boolean = false;

    private constructor() { }

    public static getInstance(): SecurityService {
        if (!SecurityService.instance) {
            SecurityService.instance = new SecurityService();
        }
        return SecurityService.instance;
    }

    /**
     * Sets whether the next app state change (e.g. returning from camera) should trigger the security lock.
     * @param value boolean
     */
    public setSkipNextLock(value: boolean): void {
        this.skipNextLock = value;
    }

    /**
     * Checks if the security lock should be skipped and RESETS the flag.
     * @returns boolean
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
