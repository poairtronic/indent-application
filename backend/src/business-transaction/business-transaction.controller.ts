import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Body,
  Param,
  ParseUUIDPipe,
  Query,
  Request,
  UseInterceptors,
  UploadedFile,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { BusinessTransactionService } from './services/business-transaction.service';
import {
  CreateBusinessTransactionDto,
  UpdateBusinessTransactionDto,
} from './dto/create-business-transaction.dto';
import { StoresIssueDto } from './dto/stores-issue.dto';
import { ProductionUpdateDto } from './dto/production-update.dto';
import { ActualCostEntryDto, FinancialClosureDto } from './dto/actual-cost-entry.dto';
import { AdminEditCostSheetDto } from './dto/admin-edit.dto';
import { QueryBusinessTransactionDto } from './dto/query-business-transaction.dto';
import { CostSheetVisibilityInterceptor } from './interceptors/cost-sheet-visibility.interceptor';

@Controller('business-transactions')
@UseInterceptors(CostSheetVisibilityInterceptor)
export class BusinessTransactionController {
  constructor(private readonly businessTransactionService: BusinessTransactionService) {}

  @Post()
  @Permissions('indent.create')
  async create(@Body() dto: CreateBusinessTransactionDto, @Request() req: any) {
    return this.businessTransactionService.createTransaction(dto, req.user.id);
  }

  @Get()
  @Permissions('indent.view')
  async findAll(@Query() query: QueryBusinessTransactionDto) {
    return this.businessTransactionService.findAllTransactions(query);
  }

  @Get('operational-summary')
  @Permissions('indent.view')
  async operationalSummary() {
    return this.businessTransactionService.getOperationalSummary();
  }

  @Get('attachments/search')
  @Permissions('documents.view', 'indent.view', 'accounts.verify', 'reports.view')
  async searchAttachments(
    @Query('businessTransactionId') businessTransactionId?: string,
    @Query('costSheetId') costSheetId?: string,
    @Query('documentType') documentType?: string,
    @Query('department') department?: string,
    @Query('uploadedBy') uploadedBy?: string,
    @Query('uploadDate') uploadDate?: string,
    @Query('fileName') fileName?: string,
    @Query('indentNumber') indentNumber?: string,
    @Query('search') search?: string,
  ) {
    return this.businessTransactionService.searchAttachments({
      businessTransactionId,
      costSheetId,
      documentType,
      department,
      uploadedBy,
      uploadDate,
      fileName,
      indentNumber,
      search,
    });
  }

  @Get(':id')
  @Permissions('indent.view')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.businessTransactionService.findTransactionById(id);
  }

  @Patch(':id')
  @Permissions('indent.edit', 'production.update')
  async updateDraft(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBusinessTransactionDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.updateDraftTransaction(id, dto, req.user.id);
  }

  @Patch(':id/admin-edit')
  @Permissions('settings.manage')
  async adminEditTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBusinessTransactionDto & { editReason?: string },
    @Request() req: any,
  ) {
    return this.businessTransactionService.adminEditTransaction(id, dto, req.user.id);
  }

  @Patch(':id/cost-sheet/admin-edit')
  @Permissions('settings.manage')
  async adminEditCostSheet(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminEditCostSheetDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.adminEditCostSheet(id, dto, req.user.id);
  }

  @Post(':id/submit')
  @Permissions('indent.submit')
  async submitDesign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.submitDesign(id, req.user.id, remarks);
  }

  // =========================================================================
  // LOOP 1: MANUFACTURING WORKFLOW OPERATIONS (STORES & PRODUCTION)
  // =========================================================================

  @Post(':id/stores/verify')
  @Permissions('stores.issue')
  async storesVerifyStock(@Param('id', ParseUUIDPipe) id: string, @Request() req: any) {
    return this.businessTransactionService.storesVerifyStock(id, req.user.id);
  }

  @Post(':id/stores/issue')
  @Permissions('stores.issue')
  async storesIssueNew(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StoresIssueDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.storesIssueMaterials(id, req.user.id, dto);
  }

  @Post(':id/stores-issue')
  @Permissions('stores.issue')
  async storesIssue(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StoresIssueDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.storesIssueMaterials(id, req.user.id, dto);
  }

  @Post(':id/items/:itemId/issue')
  @Permissions('stores.issue')
  async issueItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.issueSingleMaterialItem(id, itemId, req.user.id);
  }

  @Post(':id/production/receive')
  @Permissions('production.update')
  async productionReceiveNew(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.productionReceiveMaterials(id, req.user.id, remarks);
  }

  @Post(':id/production-receive')
  @Permissions('production.update')
  async productionReceive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.productionReceiveMaterials(id, req.user.id, remarks);
  }

  @Post(':id/production/start')
  @Permissions('production.update')
  async productionStart(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.productionStartWork(id, req.user.id, remarks);
  }

  @Patch(':id/production/progress')
  @Permissions('production.update')
  async productionProgress(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ProductionUpdateDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.productionUpdateProgress(id, req.user.id, dto);
  }

  @Post(':id/production-update')
  @Permissions('production.update')
  async productionUpdate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ProductionUpdateDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.productionUpdateProgress(id, req.user.id, dto);
  }

  @Post(':id/production/complete')
  @Permissions('production.update')
  async productionComplete(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.productionCompleteWork(id, req.user.id, remarks);
  }

  // =========================================================================
  // LOOP 2: FINANCIAL WORKFLOW & ARCHIVAL ENDPOINTS
  // =========================================================================

  @Post(':id/accounts/verify')
  @Permissions('accounts.verify')
  async accountsVerifyNew(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.startAccountsVerification(id, req.user.id, remarks);
  }

  @Post(':id/accounts-verify')
  @Permissions('accounts.verify')
  async startAccountsVerify(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.startAccountsVerification(id, req.user.id, remarks);
  }

  @Post(':id/accounts/actual-cost')
  @Permissions('accounts.verify')
  async enterActualCostsNew(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualCostEntryDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.enterActualCosts(id, req.user.id, dto);
  }

  @Post(':id/actual-costs')
  @Permissions('accounts.verify')
  async enterActualCosts(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualCostEntryDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.enterActualCosts(id, req.user.id, dto);
  }

  @Patch(':id/accounts/material-cost')
  @Permissions('accounts.verify')
  async updateMaterialCost(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    dto: { costItemId: string; actualRate: number; actualQuantity: number; remarks?: string },
    @Request() req: any,
  ) {
    return this.businessTransactionService.updateMaterialActualCosts(id, req.user.id, dto);
  }

  @Post(':id/accounts/financial-close')
  @Permissions('accounts.close')
  async financialCloseNew(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinancialClosureDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.financialClosure(id, req.user.id, dto);
  }

  @Post(':id/financial-closure')
  @Permissions('accounts.close')
  async financialClosure(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinancialClosureDto,
    @Request() req: any,
  ) {
    return this.businessTransactionService.financialClosure(id, req.user.id, dto);
  }

  @Post(':id/archive')
  @Permissions('system.archive')
  async archiveTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.archiveTransaction(id, req.user.id, remarks);
  }

  @Post(':id/complete')
  @Permissions('system.complete')
  async completeTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.completeTransaction(id, req.user.id, remarks);
  }

  // =========================================================================
  // ATTACHMENT & DOCUMENT OPERATIONS (DESIGN & ACCOUNTS DEPARTMENTS)
  // =========================================================================

  @Post(':id/attachments')
  @Permissions('indent.edit', 'accounts.verify')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024 },
    }),
  )
  async uploadAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: any,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('No file was received. Please choose a PDF or Excel file.');
    }
    return this.businessTransactionService.uploadAttachmentToIndent(id, file, req.user.id, remarks);
  }

  @Get('attachments/download/:fileName')
  @Permissions('documents.view')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async downloadAttachment(
    @Param('fileName') fileName: string,
    @Request() req: any,
    @Res() res: Response,
  ) {
    const streamInfo = await this.businessTransactionService.verifyDownloadAccess(
      fileName,
      req.user.id,
    );
    await this.businessTransactionService.logDocumentDownload(fileName, req.user.id);

    res.set({
      'Content-Type': streamInfo.contentType,
      'Content-Length': streamInfo.contentLength,
      'Content-Disposition': `inline; filename="${fileName}"`,
    });

    return streamInfo.stream.pipe(res);
  }

  @Get(':id/attachments/summary')
  @Permissions('documents.view')
  async getAttachmentSummary(@Param('id', ParseUUIDPipe) id: string) {
    return this.businessTransactionService.getAttachmentSummary(id);
  }

  @Get(':id/attachments/:attachmentId/history')
  @Permissions('documents.view')
  async getAttachmentHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId') attachmentId: string,
  ) {
    return this.businessTransactionService.getAttachmentHistory(id, attachmentId);
  }

  @Put(':id/attachments/:attachmentId')
  @Permissions('indent.edit', 'accounts.verify')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024 },
    }),
  )
  async replaceAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId') attachmentId: string,
    @UploadedFile() file: any,
    @Body('remarks') remarks: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.replaceAttachment(
      id,
      attachmentId,
      file,
      req.user.id,
      remarks,
    );
  }

  @Delete(':id/attachments/:attachmentId')
  @Permissions('indent.edit', 'accounts.verify')
  async removeAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId') attachmentId: string,
    @Request() req: any,
  ) {
    return this.businessTransactionService.deleteAttachment(id, attachmentId, req.user.id);
  }

  @Delete(':id')
  @Permissions('indent.delete')
  async deleteIndent(@Param('id', ParseUUIDPipe) id: string, @Request() req: any) {
    return this.businessTransactionService.deleteIndent(id, req.user.id);
  }
}
