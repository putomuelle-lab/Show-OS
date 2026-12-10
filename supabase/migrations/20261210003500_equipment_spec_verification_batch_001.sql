-- SHOW OS · Equipment verification batch 001, specification-level evidence
-- Individual rows become source_checked (not manufacturer_verified) only when a specific
-- value was checked against an official manufacturer product page or technical document.

with evidence(product_id,source_key,spec_key,spec_value,unit,evidence_url,notes) as (
values
-- NovaStar H9
('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','rack_units','9'::jsonb,'U','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 rack-unit size from official H-Series comparison.'),
('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_loading_capacity_h20_rj45','65000000'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 loading capacity with H_20xRJ45 sending-card configuration; not universal across card sets.'),
('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_loading_capacity_h4_opt_enhanced','130000000'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 loading capacity with H_4 OPT output-card enhanced configuration; distinguish H9 Enhanced.'),
('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_layers','80'::jsonb,'layers','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 layer count in official H-Series comparison; configuration dependent.'),
('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_input_cards','15'::jsonb,'cards','https://www.novastar.tech/product/detail.html?catid=3&id=39','Maximum input-card count listed for H9.'),
('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_output_cards','5'::jsonb,'cards','https://www.novastar.tech/product/detail.html?catid=3&id=39','Maximum output-card count listed for H9 standard model; do not conflate with H9 Enhanced.'),

-- NovaStar MCTRL4K
('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_input_resolution','"4096x2160@60Hz"'::jsonb,null,'https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Manufacturer-hosted MCTRL4K specification PDF.'),
('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_pixel_capacity_dp_hdmi','8800000'::jsonb,'pixels','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Pixel capacity for DP/HDMI input; connector-specific.'),
('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_pixel_capacity_dvi','8300000'::jsonb,'pixels','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Pixel capacity for DVI input; connector-specific.'),
('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_output_dimension_pixels','7680'::jsonb,'pixels','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Maximum custom output width or height; not the same as pixel capacity.'),
('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','ethernet_ports','16'::jsonb,'ports','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','16 Neutrik Gigabit Ethernet ports.'),
('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','optical_ports','4'::jsonb,'ports','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Four optical ports.'),

-- NovaStar VX1000
('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','loading_capacity_pixels','6500000'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=35','VX1000 loading capacity from official VX-series comparison.'),
('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','max_width_pixels','10240'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=35','Maximum width in VX-series comparison.'),
('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','max_height_pixels','8192'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=35','Maximum height in VX-series comparison.'),
('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','layers','"1x MAIN + 2x PIP"'::jsonb,null,'https://www.novastar.tech/product/detail.html?catid=3&id=35','Layer structure for VX1000, not VX400.'),
('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','ethernet_ports','10'::jsonb,'ports','https://www.novastar.tech/product/detail.html?catid=3&id=35','Ten Ethernet output ports.'),
('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','optical_ports','2'::jsonb,'ports','https://www.novastar.tech/product/detail.html?catid=3&id=35','Two optical ports.'),

-- Analog Way Aquilon C+
('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','chassis_rack_units','5'::jsonb,'RU','https://www.analogway.com/products/aquilon-cplus','Aquilon C+ chassis is 5RU; the separate Cmax has different chassis dimensions.'),
('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','max_4k60_inputs','24'::jsonb,'inputs','https://www.analogway.com/products/aquilon-cplus','Maximum configurable 4K60p inputs; installed connector cards determine actual I/O.'),
('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','max_4k60_outputs','20'::jsonb,'outputs','https://www.analogway.com/products/aquilon-cplus','Maximum configurable 4K60p outputs; installed connector cards determine actual I/O.'),
('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','max_mixing_layers_4k','12'::jsonb,'layers','https://www.analogway.com/products/aquilon-cplus','Maximum mixing layers listed for C+; configuration dependent.'),
('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','program_throughput_megapixels','120'::jsonb,'MP','https://www.analogway.com/products/aquilon-cplus','Maximum PGM throughput at 10-bit 4:4:4 as listed by manufacturer.'),

-- Barco E2 Gen 2
('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','manufacturer_part_number','"R9009203"'::jsonb,null,'https://www.barco.com/es/product/e2-gen-2','Official Barco product number.'),
('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_inputs','40'::jsonb,'inputs','https://www.barco.com/es/product/e2-gen-2','Maximum inputs with installed Event Master input cards.'),
('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_outputs','18'::jsonb,'outputs','https://www.barco.com/es/product/e2-gen-2','Maximum outputs with installed Event Master output cards.'),
('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_4k_inputs','16'::jsonb,'inputs','https://www.barco.com/es/product/e2-gen-2','Maximum 4K inputs; card configuration dependent.'),
('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_4k_outputs','8'::jsonb,'outputs','https://www.barco.com/es/product/e2-gen-2','Maximum 4K outputs; card configuration dependent.'),

-- PIXERA four Gen2
('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','available_variants','["Dual","Quad"]'::jsonb,null,'https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','Official documentation distinguishes Dual and Quad variants.'),
('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','cpu','"AMD RYZEN"'::jsonb,null,'https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','CPU family from official Gen2 specification page.'),
('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','ram_gb','256'::jsonb,'GB','https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','RAM capacity from official Gen2 specification page.'),
('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','case_dimensions_mm','"533 x 430 x 176"'::jsonb,'mm','https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','Case dimensions W x D x H from official Gen2 specification page; distinguish product maximum dimensions.'),

-- Allen & Heath DT168
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','input_type','"mic/line"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dt168/','Official DT168 page identifies mic preamps.'),
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','inputs','16'::jsonb,'inputs','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Sixteen mic preamps.'),
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','network','"Dante"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dt168/','Dante audio networking.'),
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','outputs','8'::jsonb,'outputs','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Eight balanced XLR line outputs.'),
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','output_connector','"XLR"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dt168/','Balanced XLR line outputs.'),
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','sample_rate_khz','96'::jsonb,'kHz','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Supports 48kHz and 96kHz Dante operation; 96kHz is the upper supported rate.'),
('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','preamp_gain_max_db','60'::jsonb,'dB','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Mic preamp gain up to +60dB.'),

-- Allen & Heath DX168
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','input_type','"mic/line"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dx168/','Official DX168 page identifies mic preamps.'),
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','inputs','16'::jsonb,'inputs','https://www.allen-heath.com/hardware/everything-i-o/dx168/','Sixteen mic preamps.'),
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','network','"DX"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dx168/','DX expander network.'),
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','outputs','8'::jsonb,'outputs','https://www.allen-heath.com/hardware/everything-i-o/dx168/','Eight balanced XLR line outputs.'),
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','outputs_connector','"XLR"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dx168/','Balanced XLR line outputs.'),
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','sample_rate_khz','96'::jsonb,'kHz','https://www.allen-heath.com/hardware/everything-i-o/dx168/','96kHz expander platform.'),
('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','max_cable_distance_m','100'::jsonb,'m','https://www.allen-heath.com/hardware/everything-i-o/dx168/','Maximum distance stated for supported Cat5e DX link configurations.'),

-- Avolites Tiger Touch II
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','playback_faders','20'::jsonb,'faders','https://www.avolites.com/product/tiger-touch-ii/','10 main playback faders plus 10 preset faders.'),
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','macro_executor_buttons','10'::jsonb,'buttons','https://www.avolites.com/product/tiger-touch-ii/','Macro/executor buttons listed in official product technical specification.'),
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','touchscreen_inches','15.6'::jsonb,'inches','https://www.avolites.com/product/tiger-touch-ii/','Main touchscreen diagonal.'),
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','physical_dmx_outputs','4'::jsonb,'outputs','https://www.avolites.com/product/tiger-touch-ii/','Four physical DMX outputs.'),
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','network_dmx_universes','16'::jsonb,'universes','https://www.avolites.com/product/tiger-touch-ii/','Up to 16 universes over Art-Net or sACN as listed on official product page.'),
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','max_dmx_channels','8192'::jsonb,'channels','https://www.avolites.com/product/tiger-touch-ii/','Network DMX channel capacity listed on official product page.'),
('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','integrated_ups','true'::jsonb,null,'https://www.avolites.com/product/tiger-touch-ii/','Integrated UPS is listed in official product features.')
)
update public.equipment_specs spec
set spec_value=e.spec_value,
    unit=e.unit,
    source_id=src.id,
    verified=true,
    verification_status='source_checked',
    verified_at=now(),
    verification_notes=e.notes,
    evidence_url=e.evidence_url,
    updated_at=now()
from evidence e
join public.equipment_sources src on src.source_key=e.source_key
where spec.product_id=e.product_id and spec.spec_key=e.spec_key;

with evidence(product_id,source_key,spec_key,spec_value,unit,evidence_url,notes) as (
  -- Keep this list aligned with the reviewed evidence register above.
  values
  ('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','rack_units','9'::jsonb,'U','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 rack-unit size from official H-Series comparison.'),
  ('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_loading_capacity_h20_rj45','65000000'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 loading capacity with H_20xRJ45 sending-card configuration; not universal across card sets.'),
  ('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_loading_capacity_h4_opt_enhanced','130000000'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 loading capacity with H_4 OPT output-card enhanced configuration; distinguish H9 Enhanced.'),
  ('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_layers','80'::jsonb,'layers','https://www.novastar.tech/product/detail.html?catid=3&id=39','H9 layer count in official H-Series comparison; configuration dependent.'),
  ('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_input_cards','15'::jsonb,'cards','https://www.novastar.tech/product/detail.html?catid=3&id=39','Maximum input-card count listed for H9.'),
  ('539d5ef4-a38f-4492-b4ba-54089a45ed85'::uuid,'manufacturer-novastar','max_output_cards','5'::jsonb,'cards','https://www.novastar.tech/product/detail.html?catid=3&id=39','Maximum output-card count listed for H9 standard model; do not conflate with H9 Enhanced.'),
  ('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_input_resolution','"4096x2160@60Hz"'::jsonb,null,'https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Manufacturer-hosted MCTRL4K specification PDF.'),
  ('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_pixel_capacity_dp_hdmi','8800000'::jsonb,'pixels','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Pixel capacity for DP/HDMI input; connector-specific.'),
  ('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_pixel_capacity_dvi','8300000'::jsonb,'pixels','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Pixel capacity for DVI input; connector-specific.'),
  ('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','max_output_dimension_pixels','7680'::jsonb,'pixels','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Maximum custom output width or height; not the same as pixel capacity.'),
  ('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','ethernet_ports','16'::jsonb,'ports','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','16 Neutrik Gigabit Ethernet ports.'),
  ('2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a'::uuid,'manufacturer-novastar','optical_ports','4'::jsonb,'ports','https://oss.novastar.tech/uploads/2024/11/MCTRL4K-LED-Display-Controller-Specifications-V1.2.1.pdf','Four optical ports.'),
  ('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','loading_capacity_pixels','6500000'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=35','VX1000 loading capacity from official VX-series comparison.'),
  ('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','max_width_pixels','10240'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=35','Maximum width in VX-series comparison.'),
  ('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','max_height_pixels','8192'::jsonb,'pixels','https://www.novastar.tech/product/detail.html?catid=3&id=35','Maximum height in VX-series comparison.'),
  ('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','layers','"1x MAIN + 2x PIP"'::jsonb,null,'https://www.novastar.tech/product/detail.html?catid=3&id=35','Layer structure for VX1000, not VX400.'),
  ('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','ethernet_ports','10'::jsonb,'ports','https://www.novastar.tech/product/detail.html?catid=3&id=35','Ten Ethernet output ports.'),
  ('a0dacffc-5a3d-48b6-a304-da9fb394e1b9'::uuid,'manufacturer-novastar','optical_ports','2'::jsonb,'ports','https://www.novastar.tech/product/detail.html?catid=3&id=35','Two optical ports.'),
  ('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','chassis_rack_units','5'::jsonb,'RU','https://www.analogway.com/products/aquilon-cplus','Aquilon C+ chassis is 5RU; the separate Cmax has different chassis dimensions.'),
  ('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','max_4k60_inputs','24'::jsonb,'inputs','https://www.analogway.com/products/aquilon-cplus','Maximum configurable 4K60p inputs; installed connector cards determine actual I/O.'),
  ('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','max_4k60_outputs','20'::jsonb,'outputs','https://www.analogway.com/products/aquilon-cplus','Maximum configurable 4K60p outputs; installed connector cards determine actual I/O.'),
  ('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','max_mixing_layers_4k','12'::jsonb,'layers','https://www.analogway.com/products/aquilon-cplus','Maximum mixing layers listed for C+; configuration dependent.'),
  ('8c794681-0f31-4b94-ac7f-088112375749'::uuid,'manufacturer-analogway','program_throughput_megapixels','120'::jsonb,'MP','https://www.analogway.com/products/aquilon-cplus','Maximum PGM throughput at 10-bit 4:4:4 as listed by manufacturer.'),
  ('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','manufacturer_part_number','"R9009203"'::jsonb,null,'https://www.barco.com/es/product/e2-gen-2','Official Barco product number.'),
  ('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_inputs','40'::jsonb,'inputs','https://www.barco.com/es/product/e2-gen-2','Maximum inputs with installed Event Master input cards.'),
  ('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_outputs','18'::jsonb,'outputs','https://www.barco.com/es/product/e2-gen-2','Maximum outputs with installed Event Master output cards.'),
  ('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_4k_inputs','16'::jsonb,'inputs','https://www.barco.com/es/product/e2-gen-2','Maximum 4K inputs; card configuration dependent.'),
  ('91e95b59-694d-4792-a9cb-f60f6088206a'::uuid,'manufacturer-barco','max_4k_outputs','8'::jsonb,'outputs','https://www.barco.com/es/product/e2-gen-2','Maximum 4K outputs; card configuration dependent.'),
  ('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','available_variants','["Dual","Quad"]'::jsonb,null,'https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','Official documentation distinguishes Dual and Quad variants.'),
  ('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','cpu','"AMD RYZEN"'::jsonb,null,'https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','CPU family from official Gen2 specification page.'),
  ('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','ram_gb','256'::jsonb,'GB','https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','RAM capacity from official Gen2 specification page.'),
  ('b1498f65-621f-4505-9681-b329d6049deb'::uuid,'manufacturer-pixera','case_dimensions_mm','"533 x 430 x 176"'::jsonb,'mm','https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications','Case dimensions W x D x H from official Gen2 specification page; distinguish product maximum dimensions.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','input_type','"mic/line"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dt168/','Official DT168 page identifies mic preamps.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','inputs','16'::jsonb,'inputs','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Sixteen mic preamps.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','network','"Dante"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dt168/','Dante audio networking.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','outputs','8'::jsonb,'outputs','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Eight balanced XLR line outputs.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','output_connector','"XLR"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dt168/','Balanced XLR line outputs.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','sample_rate_khz','96'::jsonb,'kHz','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Supports 48kHz and 96kHz Dante operation; 96kHz is the upper supported rate.'),
  ('251b8481-3375-4678-86ea-8be169380690'::uuid,'manufacturer-allen-heath','preamp_gain_max_db','60'::jsonb,'dB','https://www.allen-heath.com/hardware/everything-i-o/dt168/','Mic preamp gain up to +60dB.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','input_type','"mic/line"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dx168/','Official DX168 page identifies mic preamps.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','inputs','16'::jsonb,'inputs','https://www.allen-heath.com/hardware/everything-i-o/dx168/','Sixteen mic preamps.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','network','"DX"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dx168/','DX expander network.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','outputs','8'::jsonb,'outputs','https://www.allen-heath.com/hardware/everything-i-o/dx168/','Eight balanced XLR line outputs.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','outputs_connector','"XLR"'::jsonb,null,'https://www.allen-heath.com/hardware/everything-i-o/dx168/','Balanced XLR line outputs.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','sample_rate_khz','96'::jsonb,'kHz','https://www.allen-heath.com/hardware/everything-i-o/dx168/','96kHz expander platform.'),
  ('3e804301-ac76-4b21-b094-b0a3db50df32'::uuid,'manufacturer-allen-heath','max_cable_distance_m','100'::jsonb,'m','https://www.allen-heath.com/hardware/everything-i-o/dx168/','Maximum distance stated for supported Cat5e DX link configurations.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','playback_faders','20'::jsonb,'faders','https://www.avolites.com/product/tiger-touch-ii/','10 main playback faders plus 10 preset faders.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','macro_executor_buttons','10'::jsonb,'buttons','https://www.avolites.com/product/tiger-touch-ii/','Macro/executor buttons listed in official product technical specification.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','touchscreen_inches','15.6'::jsonb,'inches','https://www.avolites.com/product/tiger-touch-ii/','Main touchscreen diagonal.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','physical_dmx_outputs','4'::jsonb,'outputs','https://www.avolites.com/product/tiger-touch-ii/','Four physical DMX outputs.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','network_dmx_universes','16'::jsonb,'universes','https://www.avolites.com/product/tiger-touch-ii/','Up to 16 universes over Art-Net or sACN as listed on official product page.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','max_dmx_channels','8192'::jsonb,'channels','https://www.avolites.com/product/tiger-touch-ii/','Network DMX channel capacity listed on official product page.'),
  ('60c47195-4aa6-447d-9313-0c360d6596f4'::uuid,'manufacturer-avolites','integrated_ups','true'::jsonb,null,'https://www.avolites.com/product/tiger-touch-ii/','Integrated UPS is listed in official product features.')
)
insert into public.equipment_specs
  (product_id,spec_key,spec_value,unit,source_id,verified,verification_status,verified_at,verification_notes,evidence_url,updated_at)
select e.product_id,e.spec_key,e.spec_value,e.unit,src.id,true,'source_checked',now(),e.notes,e.evidence_url,now()
from evidence e
join public.equipment_sources src on src.source_key=e.source_key
where not exists (
  select 1 from public.equipment_specs existing
  where existing.product_id=e.product_id and existing.spec_key=e.spec_key
);
