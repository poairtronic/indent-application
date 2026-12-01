import {
  IsString,
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  Min,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AdminCostItemUpdateDto {
  @IsUUID()
  @IsNotEmpty()
  costItemId: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  predictedRate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  predictedQuantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  predictedAmount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualRate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualQuantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualAmount?: number;

  @IsString()
  @IsOptional()
  remarks?: string;
}

export class AdminProcessCostUpdateDto {
  @IsUUID()
  @IsNotEmpty()
  processCostId: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  predictedCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedHours?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualHours?: number;
}

export class AdminBroughtMaterialUpdateDto {
  @IsUUID()
  @IsNotEmpty()
  broughtMaterialId: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  quantity?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualAmount?: number;

  @IsString()
  @IsOptional()
  specification?: string;
}

export class AdminEditCostSheetDto {
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AdminCostItemUpdateDto)
  costItems?: AdminCostItemUpdateDto[];

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AdminProcessCostUpdateDto)
  processCosts?: AdminProcessCostUpdateDto[];

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AdminBroughtMaterialUpdateDto)
  broughtMaterials?: AdminBroughtMaterialUpdateDto[];

  @IsNumber()
  @Min(0)
  @IsOptional()
  designCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  overheadCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  contingencyCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualDesignCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualOverheadCost?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  actualContingencyCost?: number;

  @IsString()
  @IsOptional()
  editReason?: string;
}
