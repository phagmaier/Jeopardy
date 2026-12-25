export const sharingClass = ({ length }: number[]) => (length > 2 ? 'shared-by-many' : length === 2 ? 'shared' : undefined)
