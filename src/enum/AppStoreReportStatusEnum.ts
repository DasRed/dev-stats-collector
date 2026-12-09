enum AppStoreReportStatusEnum {
    AVAILABLE = 'available',
    /** No units on that day, Apple answers 404 "There were no sales for the date specified". */
    EMPTY     = 'empty',
    /** Report not generated yet, Apple answers 404 "Report is not available yet". */
    PENDING   = 'pending',
}

export default AppStoreReportStatusEnum;
