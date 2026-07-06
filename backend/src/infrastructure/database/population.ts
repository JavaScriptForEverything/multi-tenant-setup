import type { IAuditDocument } from '@/modules/audit/audit.type'
import type { Connection } from 'mongoose'
import { getModelByName } from './registerModels'

interface IPopulateAuditBelongsTo {
	audit: IAuditDocument,
	connection: Connection,
	selectedFields: string
}
export const populateAuditBelongsTo = async ({ audit, connection, selectedFields = 'name' }: IPopulateAuditBelongsTo): Promise<IAuditDocument> => {
	if(!audit.entity) return audit

	const EntryModel = getModelByName(connection, audit.entity) 			
	await EntryModel.populate(audit, {
		path: "belongsTo",
		model: EntryModel,
		select: selectedFields
	})

	return audit
}